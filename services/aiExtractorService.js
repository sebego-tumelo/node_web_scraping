import { setHasNewUpdate } from './updateNotificationService.js';
import { GoogleGenerativeAI } from '@google/generative-ai';
import DrawResult from '../models/DrawResult.js';
import { formatToHumanDate } from '../utils/scraperHelpers.js';

const MODEL_NAME = 'gemini-3.6-flash';

let genAI;
let model;

function getGeminiModel() {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({ 
      model: MODEL_NAME,
      generationConfig: { responseMimeType: "application/json" }
    });
  }
  return model;
}

export const processTextFile = async (fileBuffer) => {
  const model = getGeminiModel();
  
  console.log('[AI] Pipeline: Received file buffer of size:', fileBuffer.length);
  
  const textContent = fileBuffer.toString('utf-8');
  console.log('[AI] Pipeline: Extracted text content length:', textContent.length);
  
  const prompt = `Extract lottery results from the following text. 
  Output strictly a JSON array of objects adhering to this schema: 
  { "drawDate": "YYYY-MM-DD", "winningNumbers": [number] }. 
  If no results found, return an empty array [].
  Text: ${textContent}`;
  
  console.log('[AI] Pipeline: Sending prompt to Gemini (model: ' + MODEL_NAME + ')...');
  
  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const rawContent = response.text();
    
    console.log('[AI] Pipeline: Received response from Gemini.');
    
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
    
      const result = await DrawResult.bulkWrite(operations);
      console.log('[AI] Pipeline: DB bulkWrite completed. Upserted ' + result.upsertedCount + ' records.');
      if (result.upsertedCount > 0) {
        setHasNewUpdate(true);
      }
    } else {
        console.log('[AI] Pipeline: No records to save to DB.');
    }
    
    return extractedData;
  } catch (error) {
    console.error('[AI] Gemini generate error details:', {
      message: error.message,
      stack: error.stack,
    });
    
    // Enrich error message for the API response
    const enhancedError = new Error(`AI Extraction failed: ${error.message}`);
    throw enhancedError;
  }
};