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
