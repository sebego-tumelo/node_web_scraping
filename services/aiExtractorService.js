import { Ollama } from 'ollama';
import DrawResult from '../models/DrawResult.js';
import { formatToHumanDate } from '../utils/scraperHelpers.js';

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
  
  console.log('[AI] Pipeline: Received file buffer of size:', fileBuffer.length);
  
  const textContent = fileBuffer.toString('utf-8');
  console.log('[AI] Pipeline: Extracted text content length:', textContent.length);
  
  const prompt = `Extract lottery results from the following text. 
  Output strictly a JSON array of objects adhering to this schema: 
  { "drawDate": "YYYY-MM-DD", "winningNumbers": [number] }. 
  If no results found, return an empty array [].
  Text: ${textContent}`;
  
  console.log('[AI] Pipeline: Sending prompt to Ollama (model: ' + MODEL_NAME + ')...');
  
  try {
    const response = await ollamaClient.generate({
      model: MODEL_NAME,
      prompt: prompt,
      format: 'json',
      stream: false
    });
    console.log('[AI] Pipeline: Received response from Ollama.');
    // Clean up potential markdown formatting in response
    let rawContent = response.response.trim();
    if (rawContent.startsWith('```json')) {
      rawContent = rawContent.replace(/^```json\s*/, '').replace(/```\s*$/, '');
    } else if (rawContent.startsWith('```')) {
      rawContent = rawContent.replace(/^```\s*/, '').replace(/```\s*$/, '');
    }
    
    const extractedData = JSON.parse(rawContent);
    console.log('[AI] Pipeline: Successfully parsed JSON. Extracted ' + extractedData.length + ' records.');
    
    // Bulk Upsert
    const operations = extractedData.map((record) => {
      // Ensure we have properly formatted dates
      const isoDate = record.drawDate; // Assuming AI returns YYYY-MM-DD
      const humanDate = formatToHumanDate(isoDate);
      
      return {
        updateOne: {
          filter: { drawDate: isoDate },
          update: { 
            $set: { 
              drawDate: isoDate,
              secondaryDrawDate: humanDate,
              winningNumbers: record.winningNumbers,
              updatedAt: new Date() 
            } 
          },
          upsert: true
        }
      };
    });

    if (operations.length > 0) {
      console.log('[AI] Pipeline: Starting DB bulkWrite...');
    
      await DrawResult.bulkWrite(operations);
      console.log('[AI] Pipeline: DB bulkWrite completed.');
    } else {
        console.log('[AI] Pipeline: No records to save to DB.');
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