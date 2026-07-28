import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import cron from 'node-cron';
import apiRoutes from './routes/api.js';
import { scrapeDailyLotto } from './services/scraperService.js';
import DrawResult from './models/DrawResult.js';

const app = express();
app.use(express.json());

// CORS Configuration
const allowedOrigins = process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : [];
app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  }
}));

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