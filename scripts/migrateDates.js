import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import DrawResult from '../models/DrawResult.js';
import { parseDateToISO } from '../utils/scraperHelpers.js';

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
      // If already ISO format, skip (assuming simple check for YYYY-MM-DD)
      if (/^\d{4}-\d{2}-\d{2}$/.test(record.drawDate) && !record.secondaryDrawDate) {
        // Technically this might be ISO already, maybe just skip or verify
        console.log(`[Migration] Skipping ${record.drawDate} (already looks normalized)`);
        continue;
      }

      const originalDate = record.drawDate;
      const parsedDate = parseDateToISO(originalDate);

      // If parsing didn't change it, and it doesn't look like ISO, we can't reliably normalize
      if (originalDate === parsedDate && !/^\d{4}-\d{2}-\d{2}$/.test(parsedDate)) {
        console.warn(`[Migration] Could not normalize date: ${originalDate}`);
        errorCount++;
        continue;
      }

      try {
        // Update record
        await DrawResult.updateOne(
          { _id: record._id },
          { 
            $set: { 
              drawDate: parsedDate,
              secondaryDrawDate: originalDate,
              updatedAt: new Date()
            } 
          }
        );
        updatedCount++;
        console.log(`[Migration] Normalized: ${originalDate} -> ${parsedDate}`);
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
