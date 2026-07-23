import mongoose from 'mongoose';

const drawResultSchema = new mongoose.Schema({
  drawDate: { type: String, required: true, unique: true }, // Format: "YYYY-MM-DD" or raw Date String
  winningNumbers: { type: [Number], default: [] },          // Array of integers e.g., [4, 12, 19, 25, 33]
  winningNumbersRaw: { type: String, default: '' },         // Text e.g., "4 12 19 25 33"
  topPrize: { type: String, default: '' },
  winners: { type: String, default: '' },
  details: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now }
});

const DrawResult = mongoose.model('DrawResult', drawResultSchema);
export default DrawResult;