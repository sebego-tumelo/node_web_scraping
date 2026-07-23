---
type: concept
---

# Project Goals

## Backlog
- [ ] Implement AI-powered extraction of lotto data from text files using "gemma4 31b" (Cloud Model). 
    - Create `POST /api/upload` endpoint for `.txt` file uploads.
    - Implement `services/aiExtractorService.js` to interface with the Ollama cloud model API.
    - Ensure AI output conforms to `{ "drawDate": "YYYY-MM-DD", "winningNumbers": [number] }`.

## InProgress

## Done
- Modular refactoring of `server.js` and component separation.
- Smart scraping flow (full vs. incremental) on startup.
- Database schema simplification (only `drawDate` and `winningNumbers`).
- Swapped Playwright for Axios/Cheerio for resource efficiency.