# Daily Lotto Scraper API

A Node.js-based application that scrapes Daily Lotto results, stores them in MongoDB, and exposes an API to retrieve the data.

## Features

- **Automated Scraping**: Fetches lotto results daily or on-demand.
- **Data Persistence**: Stores results in MongoDB with automatic deduplication using `drawDate`.
- **API Endpoints**: Easily retrieve stored data.
- **Modular Design**: Scraper logic is separated into manageable, testable components.

## Technology Stack

- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js
- **Scraping**: Axios & Cheerio
- **Database**: MongoDB (via Mongoose)

## Getting Started

### Installation

```bash
npm install
```

### Running the Application

```bash
npm start
```

## Testing

This project uses Jest for unit and integration testing.

To run the tests, use:
```bash
npm test
```

For more details on the architecture and knowledge base, refer to the [`.okf/`](.okf/) directory.
