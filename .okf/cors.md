---
type: concept
---

# CORS Configuration

The API server uses the `cors` middleware package to handle Cross-Origin Resource Sharing (CORS).

## Configuration
CORS middleware is configured in `server.js` to dynamically allow origins based on an environment variable.

- **Allowed Origins**: Defined in the `.env` file via `ALLOWED_ORIGINS` (a comma-separated list of permitted domains).
- **Implementation**:
  The `cors` middleware checks the `Origin` header of incoming requests against the `ALLOWED_ORIGINS` list. If a match is found, access is granted. If the `Origin` header is missing (e.g., non-browser requests), access is also granted by default.
