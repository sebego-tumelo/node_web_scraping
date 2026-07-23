import axios from 'axios';
import * as cheerio from 'cheerio';
import DrawResult from '../models/DrawResult.js';
import { normalizeText, extractWinningNumbers } from '../utils/scraperHelpers.js';

const BASE_URL = 'https://nextdrawlogic.com/results/daily-lotto/history/';
const MAX_PAGES = 31;

export const scrapeDailyLotto = async (isFullScrape = false) => {
  console.log(`[Scraper] Starting scraper (fullScrape: ${isFullScrape})...`);

  const records = [];
  let currentUrl = BASE_URL;
  const maxPages = isFullScrape ? MAX_PAGES : 1;

  try {
    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      console.log(`[Scraper] Scraping page ${pageNum} of ${maxPages}...`);
      
      const { data: html } = await axios.get(currentUrl);
      const $ = cheerio.load(html);

      const $table = $('table');
      if ($table.length) {
        const $rows = $table.find('tr');

        if ($rows.length > 0) {
          const headers = [];
          $rows.eq(0).find('th, td').each((_, cell) => {
            headers.push(normalizeText($(cell).text()));
          });

          $rows.slice(1).each((_, row) => {
            const $cells = $(row).find('td, th');
            if ($cells.length === 0) return;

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

            if (rowData['Draw Date']) {
              records.push({
                drawDate: rowData['Draw Date'],
                winningNumbers: rowData['winningNumbers'] || [],
                winningNumbersRaw: rowData['winningNumbersRaw'] || '',
                topPrize: rowData['Top Prize'] || '',
                winners: rowData['Winners'] || '',
                details: rowData['Details'] || ''
              });
            }
          });
        }
      }

      // Handle Pagination
      const nextButton = $("a.next, .pagination-next, a:has-text('Next'), a:has-text('›'), a:has-text('>')").first();
      const nextUrl = nextButton.attr('href');

      if (nextUrl && pageNum < MAX_PAGES) {
        // Handle relative URLs if necessary
        currentUrl = nextUrl.startsWith('http') ? nextUrl : new URL(nextUrl, BASE_URL).href;
        await new Promise(resolve => setTimeout(resolve, 1000)); // Respectful delay
      } else {
        console.log('[Scraper] No more pages or reached limit.');
        break;
      }
    }
  } catch (err) {
    console.error('[Scraper] Exception during scrape:', err.message);
  }

  if (records.length > 0) {
    console.log(`[MongoDB] Bulk saving ${records.length} records...`);
    const operations = records.map((record) => ({
      updateOne: {
        filter: { drawDate: record.drawDate },
        update: { $set: { ...record, updatedAt: new Date() } },
        upsert: true
      }
    }));

    await DrawResult.bulkWrite(operations);
    console.log(`[MongoDB] Operation complete. Upserted ${records.length} records.`);
  } else {
    console.log('[Scraper] No records extracted.');
  }
};