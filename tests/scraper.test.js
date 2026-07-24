import { jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Mock axios BEFORE importing the service
jest.unstable_mockModule('axios', () => ({
  default: {
    get: jest.fn()
  }
}));

const { scrapePage } = await import('../services/scraperService.js');
const { default: axios } = await import('axios');

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('scrapePage parses static HTML correctly', async () => {
  const htmlPath = path.join(__dirname, 'fixtures/daily-lotto.html');
  const html = fs.readFileSync(htmlPath, 'utf-8');
  
  axios.get.mockResolvedValue({ data: html });

  const result = await scrapePage('https://mock-url.com');

  expect(result.records.length).toBe(12);
  expect(result.records[0]).toEqual({
    drawDate: 'Thursday 23 Jul 2026',
    winningNumbers: [14, 17, 22, 27, 28]
  });
  expect(result.nextUrl).toBe('https://nextdrawlogic.com/results/daily-lotto/history/?page=2');
});
