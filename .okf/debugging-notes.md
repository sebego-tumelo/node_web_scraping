---
type: concept
---

# Project Debugging and Configuration Notes

This document captures key learnings and troubleshooting patterns identified during project development.

## 1. Environment Variable Management
*   **Initialization Order**: `dotenv.config()` must be called at the very top of the entry point file (`server.js`), **before** any other module imports. This ensures that environment variables are available when other modules are loaded.
*   **Dynamic Access**: For robustness, especially when dealing with potential module loading timing issues, prefer accessing `process.env` variables directly *inside* functions rather than caching them in module-level constants at the top of a file.

## 2. API Integration Best Practices
*   **Endpoint Validation**: When receiving unexpected `HTML` responses or `405 Method Not Allowed` errors from API requests, the most likely cause is an incorrect base URL or endpoint.
    *   Examples like `ollama.com` are often public marketing domains. API requests must point to the specific API service host (e.g., `api.xyz.cloud`) provided by the provider's dashboard.
*   **Debugging Response**: When an API request fails, log the raw response data (e.g., `console.log(response.data)`) to diagnose if you are hitting a landing page (HTML) or an error message instead of the expected JSON.

## 3. Ollama SDK Integration
- **Issue**: `fetch failed` / `ECONNREFUSED` when using `ollama` SDK.
- **Root Cause**: The environment variable `OLLAMA_CLOUD_URL` was misconfigured (set to the website URL `https://ollama.com` instead of the API endpoint). This caused the SDK to ignore the configuration or fail, eventually triggering a fallback connection attempt to `localhost:11434`.
- **Lesson**: When the `ollama` SDK fails to reach a host, it may default to a local connection attempt. Always verify the `OLLAMA_CLOUD_URL` in the environment configuration is a valid API endpoint.
- **Debugging Tip**: When debugging SDK connection issues, verify the effective `host` being used and ensure it is not falling back to default values due to configuration rejection or connection failure.
## 4. Manual Data Correction
* **Issue**: Sometimes, structural changes in the target website cause automatic scraping of secondary detail pages (like prize breakdowns) to fail, resulting in empty data.
* **Troubleshooting**:
    1.  Inspect the raw HTML of the failed detail page to confirm the target selector (e.g., `h2:contains("Prize Divisions")`) still matches.
    2.  Use the `scripts/updateDrawDetails.js` utility to re-scrape and update specific records manually:
        ```bash
        node scripts/updateDrawDetails.js -f "https://nextdrawlogic.com/results/daily-lotto/YYYY-MM-DD/"
        ```
* **Lesson**: Always maintain a CLI utility for data repairs when the primary scraping pipeline might have partial failures.
