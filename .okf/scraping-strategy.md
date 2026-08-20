---
type: concept
---

# Scraping Strategy

The application employs a dynamic scraping strategy designed to maintain database currency efficiently.

## Scraping Modes

- **Full Scrape**: Fetches all available historical data. Typically performed when the database is empty.
- **Smart Incremental Scrape**: Fetches only new data.
- **Gap-Fill Scrape**: Scans all available historical pages, comparing every record against the full set of dates currently in the database, inserting only those missing.

## Smart Incremental Logic

The `scrapeDailyLotto` function implements an intelligent incremental scraping mechanism:

1.  **Cutoff Determination**: It queries the database for the most recent `drawDate`.
2.  **Dynamic Pagination**: Instead of a fixed number of pages, it traverses the website pagination links while comparing the `drawDate` of each record against the latest known date in the database.
3.  **Smart Termination**: It stops scraping immediately upon encountering a record that is already present in the database, ensuring network requests are minimized while guaranteeing data integrity.
## Multi-Step Scraping

For each draw found during pagination, the scraper performs a secondary HTTP request to the individual draw's detail page. This allows for the enrichment of records with:
- **Prize Divisions & Payouts**: Detailed breakdown of winners and prizes per division.

To ensure responsible scraping, a rate-limiting delay is implemented between these secondary requests.
