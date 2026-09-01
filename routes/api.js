import { getHasNewUpdate, setHasNewUpdate } from '../services/updateNotificationService.js';
import express from 'express';
import multer from 'multer';
import DrawResult from '../models/DrawResult.js';
import { scrapeDailyLotto } from '../services/scraperService.js';
import { processTextFile } from '../services/aiExtractorService.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// In-memory store for background job statuses
const jobStatuses = {};

// Get all scraped lotto results
router.get('/results', async (req, res) => {
  console.log('[API] Fetching all lotto results...');
  try {
    const results = await DrawResult.find().sort({ drawDate: -1 });
    res.json({ success: true, count: results.length, data: results });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Manual scrape trigger
router.post('/scrape', async (req, res) => {
  const jobId = Date.now().toString();
  jobStatuses[jobId] = { status: 'processing', type: 'scrape' };

  // Fire asynchronously without blocking response
  scrapeDailyLotto({ isFullScrape: false })
    .then(() => {
      jobStatuses[jobId] = { status: 'completed', type: 'scrape' };
      console.log(`[API] Scrape job ${jobId} completed successfully.`);
    })
    .catch((err) => {
      jobStatuses[jobId] = { status: 'failed', type: 'scrape', error: err.message };
      console.error(`[API] Scrape job ${jobId} failed: ${err.message}`);
    });

  res.status(202).json({ success: true, jobId, message: 'Scrape process initiated in background.' });
});

// AI Data Extraction endpoint
router.post('/upload', upload.single('lottoFile'), (req, res) => {
  console.log('[API] /upload received request.');
  if (!req.file) {
    console.log('[API] /upload error: No file uploaded.');
    return res.status(400).json({ success: false, error: 'No file uploaded' });
  }

  const jobId = Date.now().toString();
  jobStatuses[jobId] = { status: 'processing', type: 'ai' };
  console.log(`[API] /upload file received. Job ID: ${jobId}`);

  // Start processing in background without blocking the response
  processTextFile(req.file.buffer)
    .then((results) => {
      jobStatuses[jobId] = { status: 'completed', type: 'ai', count: results.length };
      console.log(`[API] AI processing completed successfully. Job ${jobId} processed ${results.length} records.`);
    })
    .catch((err) => {
      jobStatuses[jobId] = { status: 'failed', type: 'ai', error: err.message };
      console.error(`[API] AI processing failed for job ${jobId}: ${err.message}`);
    });

  // Return immediate acknowledgment with Job ID
  console.log('[API] /upload returning 202 Accepted.');
  res.status(202).json({ success: true, jobId, message: 'File received. AI extraction process initiated in background.' });
});

// Check status of Scrape or AI Data Extraction
router.get('/status/:jobId', (req, res) => {
  const job = jobStatuses[req.params.jobId];
  if (!job) {
    return res.status(404).json({ success: false, message: 'Job not found' });
  }
  res.json({ success: true, ...job });
});

// Check for new updates
router.get('/newupdate', (req, res) => {
  const hasUpdate = getHasNewUpdate();
  if (hasUpdate) {
    setHasNewUpdate(false); // Consume the update notification
    res.json({ success: true, hasNewUpdate: true, message: 'New update available!' });
  } else {
    res.json({ success: true, hasNewUpdate: false, message: 'No new updates.' });
  }
});

// Wake up endpoint
router.get('/wakeup', (req, res) => {
  res.json({ success: true, msg: 'Im awake' });
});

export default router;