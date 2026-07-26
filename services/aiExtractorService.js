import { Ollama } from 'ollama';
import DrawResult from '../models/DrawResult.js';

const MODEL_NAME = 'gemma4:31b';

let ollamaClient;
function getOllamaClient() {
  console.log('ollamaClient status:', ollamaClient ? 'Initialized' : 'Not initialized');
  if (!ollamaClient) {
    ollamaClient = new Ollama({
      host: process.env.OLLAMA_CLOUD_URL,
      headers: {
        Authorization: `Bearer ${process.env.OLLAMA_API_KEY}`
      }
    });
  }
  return ollamaClient;
}

export const processTextFile = async (fileBuffer) => {
  const ollamaClient = getOllamaClient();

  console.log('ollamaClient status after getOllamaClient call:', ollamaClient ? 'Initialized' : 'Not initialized');
  
  console.log('[AI] Processing request...');
  console.log('[AI] OLLAMA_CLOUD_URL:', process.env.OLLAMA_CLOUD_URL);
  console.log('[AI] ollamaClient config:', {
    host: ollamaClient.host,
    // Note: Can't easily log headers due to security/structure
  });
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
    
    // Clean up potential markdown formatting in response
    let rawContent = response.response.trim();
    if (rawContent.startsWith('```json')) {
      rawContent = rawContent.replace(/^```json\s*/, '').replace(/```\s*$/, '');
    } else if (rawContent.startsWith('```')) {
      rawContent = rawContent.replace(/^```\s*/, '').replace(/```\s*$/, '');
    }
    
    const extractedData = JSON.parse(rawContent);
    
    // Bulk Upsert
    const operations = extractedData.map((record) => ({
      updateOne: {
        filter: { drawDate: record.drawDate },
        update: { 
          $set: { 
            ...record, 
            secondaryDrawDate: record.secondaryDrawDate || record.drawDate,
            updatedAt: new Date() 
          } 
        },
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