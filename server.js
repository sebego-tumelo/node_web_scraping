import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import mongoose from 'mongoose';
import cron from 'node-cron';
import apiRoutes from './routes/api.js';
import { scrapeDailyLotto } from './services/scraperService.js';
import DrawResult from './models/DrawResult.js';

const app = express();
app.use(express.json());

// CORS Configuration
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "https://effective-guacamole-q6w74jrvpv72xvw9-5173.app.github.dev");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// -------------------------------------------------------------
// 1. API Endpoints
// -------------------------------------------------------------
app.use('/api', apiRoutes);

// -------------------------------------------------------------
// 2. Database Connection & Server Initialization
// -------------------------------------------------------------
const PORT = process.env.PORT || 3000;

try {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas');

  const server = app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
  server.timeout = 300000; // 5 minutes

  // Run initial scrape on server launch
  const count = await DrawResult.countDocuments();
  if (count === 0) {
    console.log('[Startup] No records found, performing full scrape.');
    await scrapeDailyLotto(true);
  } else {
    console.log('[Startup] Records found, performing incremental scrape.');
    await scrapeDailyLotto(false);
  }

  // Schedule automated scrape every night at midnight (00:00)
  cron.schedule('0 0 * * *', () => {
    console.log('[Cron] Running scheduled daily lotto scrape...');
    scrapeDailyLotto(false);
  });
} catch (err) {
  console.error('Initialization error:', err);
}