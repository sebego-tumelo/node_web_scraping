import mongoose from 'mongoose';

const drawResultSchema = new mongoose.Schema({
  drawDate: { type: String, required: true, unique: true }, // Format: "YYYY-MM-DD"
  secondaryDrawDate: { type: String },                    // Original format
  winningNumbers: { type: [Number], default: [] },          // Array of integers
  updatedAt: { type: Date, default: Date.now }
});

const DrawResult = mongoose.model('DrawResult', drawResultSchema);
export default DrawResult;