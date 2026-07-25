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
- **Best Practice (Lazy Initialization)**: To prevent ESM top-level import issues where environment variables might be accessed before `dotenv.config()` is fully processed, always implement lazy initialization for clients that depend on `process.env`. Create a factory function (e.g., `getClient()`) that initializes the client on the first request, ensuring it reads the current, loaded environment variables.
