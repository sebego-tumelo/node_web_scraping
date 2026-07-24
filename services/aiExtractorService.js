import axios from 'axios';
import DrawResult from '../models/DrawResult.js';

// Remove the constant assignment at the top
const MODEL_NAME = 'gemma4-31b';

export const processTextFile = async (fileBuffer) => {
  const OLLAMA_URL = process.env.OLLAMA_CLOUD_URL; // Read directly here
  const textContent = fileBuffer.toString('utf-8');
  
  const prompt = `Extract lottery results from the following text. 
  Output strictly a JSON array of objects adhering to this schema: 
  { "drawDate": "YYYY-MM-DD", "winningNumbers": [number] }. 
  If no results found, return an empty array [].
  Text: ${textContent}`;
  console.log('URL:', OLLAMA_URL);
  console.log('OLLAMA_URL:', process.env.OLLAMA_CLOUD_URL);
  const response = await axios.post(OLLAMA_URL, {
    model: MODEL_NAME,
    prompt: prompt,
    format: 'json',
    stream: false
  }, {
    headers: {
      'Authorization': `Bearer ${process.env.OLLAMA_API_KEY}`,
      'Content-Type': 'application/json'
    }
  });

  const extractedData = JSON.parse(response.data.response);
  
  // Bulk Upsert
  const operations = extractedData.map((record) => ({
    updateOne: {
      filter: { drawDate: record.drawDate },
      update: { $set: { ...record, updatedAt: new Date() } },
      upsert: true
    }
  }));

  if (operations.length > 0) {
    await DrawResult.bulkWrite(operations);
  }
  
  return extractedData;
};