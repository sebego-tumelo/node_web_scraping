---
type: concept
---

# Scraping Strategy: Configuration-Driven Selectors

To ensure maintainability and resilience against changes in the target website's HTML structure, we utilize a **Configuration-Driven Selector Strategy**.

## Overview
Instead of hardcoding CSS selectors directly into the scraper service logic, we maintain them in a central configuration file. This allows for quick updates if the website's layout changes and provides a clear place to manage target elements.

## File: `config/scraperConfig.js`
This file exports an object containing all selectors used by the scraper.
Example:
```javascript
export const SCRAPER_CONFIG = {
  selectors: {
    dailyLottoTable: '[aria-label="Daily Lotto results table"]',
  }
};
```

## Resilience and Defensive Coding
When implementing scraping logic using these selectors, we follow these practices:
1.  **Validation**: Before attempting to traverse the DOM, we explicitly check if the element defined by the selector exists.
2.  **Error Handling**: If the selector fails (e.g., the element is not found), we log a clear warning and fail gracefully, rather than allowing the application to attempt to scrape incorrect or non-existent data.
