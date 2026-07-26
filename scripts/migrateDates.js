import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import DrawResult from '../models/DrawResult.js';
import { parseDateToISO, formatToHumanDate } from '../utils/scraperHelpers.js';

async function migrateDates() {
  console.log('[Migration] Starting date normalization...');

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('[Migration] Connected to MongoDB.');

    const results = await DrawResult.find();
    console.log(`[Migration] Found ${results.length} records to process.`);

    let updatedCount = 0;
    let errorCount = 0;

    for (const record of results) {
      // Check if secondaryDrawDate is in the desired format (Weekday DD Mon YYYY)
      // Regex check: \w+ \d{2} \w{3} \d{4}
      if (/^\w+ \d{2} \w{3} \d{4}$/.test(record.secondaryDrawDate)) {
        console.log(`[Migration] Skipping ${record.drawDate} (already has formatted secondaryDrawDate)`);
        continue;
      }

      // If it exists but isn't formatted, or doesn't exist, we need to format it
      const isoDate = record.drawDate; // Assuming drawDate is already normalized YYYY-MM-DD
      const humanDate = formatToHumanDate(isoDate);

      try {
        // Update record
        await DrawResult.updateOne(
          { _id: record._id },
          { $set: { secondaryDrawDate: humanDate, updatedAt: new Date() } }
        );
        updatedCount++;
        console.log(`[Migration] Updated ${record.drawDate}: secondaryDrawDate -> ${humanDate}`);
      } catch (err) {
        console.error(`[Migration] Error updating ${record._id}:`, err.message);
        errorCount++;
      }
    }

    console.log(`[Migration] Finished. Updated: ${updatedCount}, Errors: ${errorCount}`);
  } catch (err) {
    console.error('[Migration] Failed:', err);
  } finally {
    await mongoose.disconnect();
    console.log('[Migration] Disconnected.');
  }
}

migrateDates();
