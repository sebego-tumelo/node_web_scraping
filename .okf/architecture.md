---
type: concept
---

# Architecture

The `daily-lotto-scraper-api` is a Node.js-based application that scrapes lottery data, stores it in MongoDB, and exposes an API to retrieve the data.

## Project Structure
- `models/`: Database schemas.
- `services/`: Business logic (scraping).
- `routes/`: API endpoint definitions.
- `utils/`: Helper functions.
- `server.js`: Application entry point.

## Technology Stack

- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js
- **Scraping**: [Scraping Strategy](./scraping-strategy.md) using Axios (HTTP requests) & Cheerio (DOM parsing).
- **AI Extraction**: An endpoint (`POST /api/upload`) accepts raw text files containing lotto results. The file is received, and the AI extraction process is triggered asynchronously in the background. The API immediately returns a 202 Accepted response. The Ollama SDK is used to interface with an AI model (Ollama Cloud) to parse unstructured text into the required JSON schema for database storage.
- **Database**: [Database Schema](./database-schema.md) (MongoDB via Mongoose ODM).
- **Scheduling**: `node-cron` for automated tasks

## High-Level Data Flow

1.  **Ingestion (Scraping)**:
    - Triggered on server startup (Full scrape if database is empty, otherwise incremental) and daily via cron (incremental).
    - Can be triggered manually via POST `/api/scrape` (initiates an asynchronous scraping process and returns a `jobId`).
    - Uses Axios for HTTP requests and Cheerio for DOM parsing.
    - Navigates to `https://nextdrawlogic.com/results/daily-lotto/history/`.
    - Parses tables using Cheerio.
    - Extracts `drawDate`, `winningNumbers`, `topPrize`, `winners`, `details`.
2.  **Persistence**:
    - Data is bulk-upserted into MongoDB using `DrawResult.bulkWrite()`. The `drawDate` is used as a unique key for upsert operations.
3.  **API**:
    - GET `/api/results`: Retrieves all results, sorted by `drawDate` descending.
    - POST `/api/scrape`: Initiates an asynchronous scraping process, returns a `jobId`.
    - POST `/api/upload`: Receives a file and initiates an asynchronous AI extraction process, returning a `jobId`.
    - GET `/api/status/:jobId`: Retrieves the status of a specific job (scrape or AI extraction).
