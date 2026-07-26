---
type: concept
---

# Database Migrations

This document details policies and procedures for handling database schema changes and data normalization.

## Date Normalization
- **Policy**: All `drawDate` fields must be stored in ISO 8601 format (`YYYY-MM-DD`). Every record must also have a `secondaryDrawDate` field in the format `Weekday DD Mon YYYY` (e.g., "Friday 24 Jul 2026").
- **Implementation**:
    - The `scrapeDailyLotto` service uses `utils/scraperHelpers.js` to parse human-readable date strings into `YYYY-MM-DD` and to generate the `secondaryDrawDate`.
    - AI extraction (`processTextFile`) parses the AI output to ensure `drawDate` is `YYYY-MM-DD` and generates the corresponding `secondaryDrawDate`.
    - **Migration Tool**: A script is available at `scripts/migrateDates.js` to perform a one-time normalization of `drawDate` fields, moving the original value to `secondaryDrawDate` and setting `drawDate` to `YYYY-MM-DD`, followed by formatting `secondaryDrawDate` to the required `Weekday DD Mon YYYY` format.
