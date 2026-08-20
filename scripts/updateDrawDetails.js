import { fetchDrawDetails } from '../services/scraperService.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import DrawResult from '../models/DrawResult.js';

dotenv.config();

async function run() {
  const args = process.argv.slice(2);
  const urlIndex = args.indexOf('-f');
  if (urlIndex === -1 || !args[urlIndex + 1]) {
    console.error('Usage: npm run update-details -- -f <url>');
    process.exit(1);
  }

  const url = args[urlIndex + 1];
  
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/lotto');
  
  console.log(`[Script] Updating details from: ${url}`);
  
  const prizeDivisions = await fetchDrawDetails(url);
  
  if (prizeDivisions.length === 0) {
    console.log('[Script] No prize divisions found. Check the URL or table structure.');
  } else {
    // Extract date from URL to find the document
    // URL format: .../19-august-2026/
    const dateMatch = url.match(/(\d+-[a-z]+-\d{4})/);
    if (!dateMatch) {
      console.error('[Script] Could not extract date from URL.');
    } else {
      const dateStr = dateMatch[1];
      // Convert e.g., 19-august-2026 to 2026-08-19
      const d = new Date(dateStr);
      const isoDate = d.toISOString().split('T')[0];
      
      console.log(`[Script] Updating DrawResult for date: ${isoDate}`);
      
      const result = await DrawResult.updateOne(
        { drawDate: isoDate },
        { $set: { prizeDivisions, updatedAt: new Date() } }
      );
      
      console.log(`[Script] Update result:`, result);
    }
  }
  
  await mongoose.disconnect();
}

run().catch(console.error);
