import express from 'express';
import DrawResult from '../models/DrawResult.js';
import { scrapeDailyLotto } from '../services/scraperService.js';

const router = express.Router();

// Get all scraped lotto results
router.get('/results', async (req, res) => {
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
  scrapeDailyLotto();
  res.json({ success: true, message: 'Scrape process initiated in background.' });
});

export default router;