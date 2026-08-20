import { setHasNewUpdate } from './updateNotificationService.js';
import axios from 'axios';
import { SCRAPER_CONFIG } from '../config/scraperConfig.js';
import * as cheerio from 'cheerio';
import DrawResult from '../models/DrawResult.js';
import { normalizeText, extractWinningNumbers, parseDateToISO } from '../utils/scraperHelpers.js';

const BASE_URL = 'https://nextdrawlogic.com/results/daily-lotto/history/';
const MAX_PAGES = 31;

export const fetchDrawDetails = async (url) => {
  console.log(`[Scraper] Fetching details from: ${url}`);
  try {
    const { data: html } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    const $ = cheerio.load(html);
    const prizeDivisions = [];
    
    // Attempt to find the "Prize Divisions" table
    const $table = $('#payouts table').length > 0 
      ? $('#payouts table').first() 
      : $('h2:contains("Prize Divisions"), h3:contains("Prize Divisions")').nextAll('table').first();
    
    if ($table.length > 0) {
      $table.find('tr').slice(1).each((_, row) => {
        const $cells = $(row).find('td');
        if ($cells.length >= 4) {
          prizeDivisions.push({
            division: normalizeText($($cells[0]).text()),
            matches: normalizeText($($cells[1]).text()),
            winners: parseInt(normalizeText($($cells[2]).text()).replace(/,/g, ''), 10) || 0,
            prize: {
              amount: parseFloat(normalizeText($($cells[3]).text()).replace(/[^0-9.]/g, '')) || 0,
              currency: 'ZAR'
            }
          });
        }
      });
    }
    
    return prizeDivisions;
  } catch (err) {
    console.error(`[Scraper] Error fetching details for ${url}:`, err.message || err);
    return [];
  }
};

export const scrapePage = async (url = BASE_URL) => {
  console.log(`[Scraper] Scraping page ${url}...`);

  try {
    const { data: html } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    const $ = cheerio.load(html);
    const records = [];

    const $tableContainer = $(SCRAPER_CONFIG.selectors.dailyLottoTable);
    if (!$tableContainer.length) {
      console.warn('[Scraper] Could not find Daily Lotto table using selector:', SCRAPER_CONFIG.selectors.dailyLottoTable);
      return { records: [], nextUrl: null };
    }

    const $table = $tableContainer.is('table') ? $tableContainer : $tableContainer.find('table');
    const $rows = $table.find('tr');

    if ($rows.length > 0) {
      const headers = [];
      $rows.eq(0).find('th, td').each((_, cell) => {
        headers.push(normalizeText($(cell).text()));
      });

      const rows = $rows.slice(1).get();
      const recordsPromises = rows.map(async (row) => {
        const $row = $(row);
        const $cells = $row.find('td, th');
        if ($cells.length === 0) return null;

        const rowData = {};
        $cells.each((index, cell) => {
          const $cell = $(cell);
          const headerKey = headers[index] ? headers[index] : `Column${index + 1}`;

          if (headerKey.toLowerCase() === 'winning numbers') {
            const numbers = extractWinningNumbers($cell);
            rowData['winningNumbers'] = numbers;
            rowData['winningNumbersRaw'] = numbers.join(' ');
          } else {
            rowData[headerKey] = normalizeText($cell.text());
          }
        });

        const $link = $row.find('a');
        const detailUrl = $link.length > 0 ? $link.attr('href') : null;

        if (rowData['Draw Date']) {
          const isoDate = parseDateToISO(rowData['Draw Date']);
          
          // Fetch details if we have a URL
          let prizeDivisions = [];
          if (detailUrl) {
            const absoluteDetailUrl = detailUrl.startsWith('http') ? detailUrl : new URL(detailUrl, url).href;
            prizeDivisions = await fetchDrawDetails(absoluteDetailUrl);
            // Rate limit
            await new Promise(resolve => setTimeout(resolve, 500));
          }

          return {
            drawDate: isoDate,
            secondaryDrawDate: rowData['Draw Date'],
            winningNumbers: rowData['winningNumbers'] || [],
            prizeDivisions
          };
        }
        return null;
      });

      const processedRecords = await Promise.all(recordsPromises);
      records.push(...processedRecords.filter(r => r !== null));
    }

    // Handle Pagination
    const nextButton = $("a.next, .pagination-next, a:contains('Next'), a:contains('›'), a:contains('>')").first();
    const nextUrl = nextButton.attr('href');

    return {
      records,
      nextUrl: nextUrl ? (nextUrl.startsWith('http') ? nextUrl : new URL(nextUrl, url).href) : null
    };
  } catch (err) {
    console.error(`[Scraper] Exception during scrape of ${url}:`, err.message || err);
    return { records: [], nextUrl: null };
  }
};

export const storeRecords = async (records) => {
  if (records.length > 0) {
    console.log(`[MongoDB] Bulk saving ${records.length} records...`);
    const operations = records.map((record) => ({
      updateOne: {
        filter: { drawDate: record.drawDate },
        update: { $set: { ...record, updatedAt: new Date() } },
        upsert: true
      }
    }));

    const result = await DrawResult.bulkWrite(operations);
    console.log(`[MongoDB] Operation complete. Upserted ${result.upsertedCount} records.`);
    if (result.upsertedCount > 0) {
      setHasNewUpdate(true);
    }
  } else {
    console.log('[Scraper] No records extracted to store.');
  }
};

export const scrapeDailyLotto = async (options = {}) => {
  const { isFullScrape = false, isGapFill = false } = typeof options === 'boolean' ? { isFullScrape: options } : options;
  console.log(`[Scraper] Starting scraper (fullScrape: ${isFullScrape}, gapFill: ${isGapFill})...`);

  // 1. Determine cutoff date or existing dates
  let latestDate = new Date(0);
  let existingDatesSet;

  if (isGapFill) {
    const allRecords = await DrawResult.find({}, { drawDate: 1 });
    existingDatesSet = new Set(allRecords.map(r => r.drawDate));
    console.log(`[Scraper] Gap-Fill mode: Loaded ${existingDatesSet.size} existing dates.`);
  } else if (!isFullScrape) {
    const latestResult = await DrawResult.findOne().sort({ drawDate: -1 });
    if (latestResult) {
      latestDate = new Date(latestResult.drawDate);
      console.log(`[Scraper] Found latest record in DB from: ${latestDate.toISOString()}`);
    } else {
      console.log('[Scraper] No existing records found in DB. Performing full scrape.');
      isFullScrape = true; // Auto-upgrade to full scrape if DB is empty
    }
  }

  let currentUrl = BASE_URL;
  const allRecords = [];
  let pageNum = 0;

  // 2. Dynamic loop
  while (currentUrl && pageNum < MAX_PAGES) {
    pageNum++;
    const { records, nextUrl } = await scrapePage(currentUrl);

    // 3. Filter records
    let newRecords;
    if (isGapFill) {
      // In gap-fill, only keep records not in DB
      newRecords = records.filter(record => !existingDatesSet.has(record.drawDate));
    } else {
      // In normal/incremental, keep records newer than latestDate
      newRecords = records.filter(record => new Date(record.drawDate) > latestDate);
    }

    const hasOldRecords = records.some(record => isGapFill 
      ? existingDatesSet.has(record.drawDate) 
      : new Date(record.drawDate) <= latestDate);

    if (newRecords.length > 0) {
      allRecords.push(...newRecords);
    }

    // 4. Smart Termination
    // Only terminate early in incremental mode (not full or gap-fill)
    if (!isFullScrape && !isGapFill && hasOldRecords) {
      console.log('[Scraper] Encountered existing records. Stopping pagination.');
      break;
    }

    if (nextUrl) {
      currentUrl = nextUrl;
      await new Promise(resolve => setTimeout(resolve, 1000));
    } else {
      console.log('[Scraper] No more pages.');
      break;
    }
  }

  await storeRecords(allRecords);
};
