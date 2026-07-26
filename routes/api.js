import express from 'express';
import multer from 'multer';
import DrawResult from '../models/DrawResult.js';
import { scrapeDailyLotto } from '../services/scraperService.js';
import { processTextFile } from '../services/aiExtractorService.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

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
  // Fire asynchronously without blocking response
  scrapeDailyLotto(false);
  res.json({ success: true, message: 'Scrape process initiated in background.' });
});

// AI Data Extraction endpoint
router.post('/upload', upload.single('lottoFile'), (req, res) => {
  console.log('[API] /upload received request.');
  if (!req.file) {
    console.log('[API] /upload error: No file uploaded.');
    return res.status(400).json({ success: false, error: 'No file uploaded' });
  }

  console.log('[API] /upload file received, buffer size:', req.file.buffer.length);

  // Start processing in background without blocking the response
  processTextFile(req.file.buffer)
    .then((results) => {
      console.log(`[API] AI processing completed successfully. Processed ${results.length} records.`);
    })
    .catch((err) => {
      console.error(`[API] AI processing failed: ${err.message}`);
    });

  // Return immediate acknowledgment
  console.log('[API] /upload returning 202 Accepted.');
  res.status(202).json({ success: true, message: 'File received. AI extraction process initiated in background.' });
});

export default router;