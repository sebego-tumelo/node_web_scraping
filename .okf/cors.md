---
type: concept
---

# CORS Configuration

The API server is configured to allow Cross-Origin Resource Sharing (CORS) from specific origins to support frontend applications hosted on different domains.

## Configuration
CORS middleware is implemented in `server.js` using `app.use()` to set the required headers:
- `Access-Control-Allow-Origin`: Configured to allow `https://effective-guacamole-q6w74jrvpv72xvw9-5173.app.github.dev`.
- `Access-Control-Allow-Headers`: Allows standard headers (`Origin, X-Requested-With, Content-Type, Accept`).
- `Access-Control-Allow-Methods`: Allows standard methods (`GET, POST, PUT, DELETE, OPTIONS`).
- Preflight `OPTIONS` requests are handled by returning a `200` status.
