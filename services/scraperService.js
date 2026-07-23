import { chromium } from 'playwright';
import * as cheerio from 'cheerio';
import DrawResult from '../models/DrawResult.js';
import { normalizeText, extractWinningNumbers } from '../utils/scraperHelpers.js';

const BASE_URL = 'https://nextdrawlogic.com/results/daily-lotto/history/';
const MAX_PAGES = 31;

export const scrapeDailyLotto = async () => {
  console.log(`[Scraper] Launching browser engine...`);
  
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-dev-shm-usage', '--no-sandbox', '--disable-setuid-sandbox']
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  const records = [];

  try {
    console.log(`[Scraper] Navigating to ${BASE_URL}`);
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    let pageNum = 1;

    while (pageNum <= MAX_PAGES) {
      console.log(`[Scraper] Scraping page ${pageNum} of ${MAX_PAGES}...`);

      await page.waitForSelector('table', { timeout: 15000 });
      const html = await page.content();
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

      if (pageNum >= MAX_PAGES) {
        console.log(`[Scraper] Target limit of ${MAX_PAGES} pages reached.`);
        break;
      }

      const nextButton = page.locator("a.next, .pagination-next, a:has-text('Next'), a:has-text('›'), a:has-text('>')").first();

      if (await nextButton.isVisible()) {
        try {
          await nextButton.scrollIntoViewIfNeeded();
          await nextButton.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(1500);
          pageNum++;
        } catch (err) {
          console.error(`[Scraper] Pagination error at page ${pageNum}:`, err.message);
          break;
        }
      } else {
        console.log('[Scraper] No more visible "Next" page buttons found.');
        break;
      }
    }
  } catch (err) {
    console.error('[Scraper] Exception during scrape:', err.message);
  } finally {
    await browser.close();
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