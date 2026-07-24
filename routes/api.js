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
router.post('/upload', upload.single('lottoFile'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const results = await processTextFile(req.file.buffer);
    res.json({ success: true, count: results.length, message: 'Data processed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;