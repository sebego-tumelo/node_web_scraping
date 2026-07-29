import { scrapeDailyLotto } from '../services/scraperService.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/lotto');
  
  const args = process.argv.slice(2);
  const isGapFill = args.includes('--mode=gap-fill');
  
  console.log(`Starting scraper in mode: ${isGapFill ? 'gap-fill' : 'default'}`);
  
  await scrapeDailyLotto({ isGapFill });
  
  await mongoose.disconnect();
}

run().catch(console.error);
