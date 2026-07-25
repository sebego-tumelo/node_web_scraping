import { Ollama } from 'ollama';
import DrawResult from '../models/DrawResult.js';

const MODEL_NAME = 'gemma4-31b';

// Create a custom fetch that injects the headers
const customFetch = (url, options) => {
  options.headers = {
    ...options.headers,
    'Authorization': `Bearer ${process.env.OLLAMA_API_KEY}`,
    'Content-Type': 'application/json'
  };
  return fetch(url, options);
};

const ollamaClient = new Ollama({
  host: process.env.OLLAMA_CLOUD_URL,
  fetch: customFetch // Pass the custom fetch here
});

export const processTextFile = async (fileBuffer) => {
  console.log('[AI] Processing request...');
  console.log('[AI] OLLAMA_CLOUD_URL:', process.env.OLLAMA_CLOUD_URL);
  const textContent = fileBuffer.toString('utf-8');
  
  const prompt = `Extract lottery results from the following text. 
  Output strictly a JSON array of objects adhering to this schema: 
  { "drawDate": "YYYY-MM-DD", "winningNumbers": [number] }. 
  If no results found, return an empty array [].
  Text: ${textContent}`;
  
  try {
    const response = await ollamaClient.generate({
      model: MODEL_NAME,
      prompt: prompt,
      format: 'json',
      stream: false
    });

    console.log('[AI] Raw response data:', JSON.stringify(response, null, 2));    
    const extractedData = JSON.parse(response.response);
    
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
  } catch (error) {
    console.error('[AI] Ollama generate error details:', {
      message: error.message,
      cause: error.cause,
      stack: error.stack,
    });
    
    // Enrich error message for the API response
    const enhancedError = new Error(`AI Extraction failed: ${error.message}${error.cause ? ' - ' + error.cause.message : ''}`);
    throw enhancedError;
  }
};