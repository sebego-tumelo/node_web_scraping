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
      // If already has secondaryDrawDate, skip
      if (record.secondaryDrawDate) {
        console.log(`[Migration] Skipping ${record.drawDate} (already has secondaryDrawDate)`);
        continue;
      }

      const originalDate = record.drawDate;
      const parsedDate = parseDateToISO(originalDate);

      // Prepare updates
      const updateData = {
        drawDate: parsedDate,
        secondaryDrawDate: originalDate,
        updatedAt: new Date()
      };

      try {
        // Update record
        await DrawResult.updateOne(
          { _id: record._id },
          { $set: updateData }
        );
        updatedCount++;
        console.log(`[Migration] Updated: ${originalDate} -> ${parsedDate} (secondary: ${originalDate})`);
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
