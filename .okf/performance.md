---
type: concept
---

# Performance Tuning

This document tracks performance optimizations and configuration settings aimed at improving application stability and responsiveness.

## Timeout Configuration
- **Issue**: AI extraction requests (via `POST /api/upload`) were timing out due to long-running generation processes by the AI model.
- **Solution**: 
    1. Initially, increased the server connection timeout from the default to 5 minutes (`300000ms`) in `server.js` (`server.timeout = 300000;`).
    2. Later, migrated from Ollama to Google's Gemini API (`gemini-1.5-flash`) to drastically reduce inference latency and improve API responsiveness.
