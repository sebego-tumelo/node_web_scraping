import express from 'express';
import mongoose from 'mongoose';
import { chromium } from 'playwright';
import * as cheerio from 'cheerio';
import cron from 'node-cron';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const BASE_URL = 'https://nextdrawlogic.com/results/daily-lotto/history/';
const MAX_PAGES = 31; // Configured target limit matching your Python script

// -------------------------------------------------------------
// 1. Mongoose Schema & Model (Normalized for MongoDB lookup)
// -------------------------------------------------------------
const drawResultSchema = new mongoose.Schema({
  drawDate: { type: String, required: true, unique: true }, // Format: "YYYY-MM-DD" or raw Date String
  winningNumbers: { type: [Number], default: [] },          // Array of integers e.g., [4, 12, 19, 25, 33]
  winningNumbersRaw: { type: String, default: '' },         // Text e.g., "4 12 19 25 33"
  topPrize: { type: String, default: '' },
  winners: { type: String, default: '' },
  details: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now }
});

const DrawResult = mongoose.model('DrawResult', drawResultSchema);

// -------------------------------------------------------------
// 2. Helper Functions (Equivalent to Python Regex Cleaners)
// -------------------------------------------------------------
const normalizeText = (text) => {
  if (!text) return '';
  return text
    .replace(/\u00a0/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const extractWinningNumbers = ($cell) => {
  const text = $cell.text();
  const matches = text.match(/\d+/g);
  return matches ? matches.map(Number) : [];
};

// -------------------------------------------------------------
// 3. Core Scraping Function (Playwright ES6)
// -------------------------------------------------------------
const scrapeDailyLotto = async () => {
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

      // Check pagination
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

  // Bulk Upsert into MongoDB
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

// -------------------------------------------------------------
// 4. API Endpoints
// -------------------------------------------------------------

// Get all scraped lotto results
app.get('/api/results', async (req, res) => {
  try {
    const results = await DrawResult.find().sort({ drawDate: -1 });
    res.json({ success: true, count: results.length, data: results });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Manual scrape trigger
app.post('/api/scrape', async (req, res) => {
  // Fire asynchronously without blocking response
  scrapeDailyLotto();
  res.json({ success: true, message: 'Scrape process initiated in background.' });
});

// -------------------------------------------------------------
// 5. Database Connection & Server Initialization
// -------------------------------------------------------------
const PORT = process.env.PORT || 3000;

try {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas');

  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });

  // Run initial scrape on server launch
  scrapeDailyLotto();

  // Schedule automated scrape every night at midnight (00:00)
  cron.schedule('0 0 * * *', () => {
    console.log('[Cron] Running scheduled daily lotto scrape...');
    scrapeDailyLotto();
  });
} catch (err) {
  console.error('Initialization error:', err);
}