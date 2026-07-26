---
type: concept
---

# Database Migrations

This document details policies and procedures for handling database schema changes and data normalization.

## Date Normalization
- **Policy**: All `drawDate` fields must be stored in ISO 8601 format (`YYYY-MM-DD`).
- **Implementation**:
    - The `scrapeDailyLotto` service uses `utils/scraperHelpers.js` to parse human-readable date strings (e.g., "Friday 24 Jul 2026") into `YYYY-MM-DD` before insertion.
    - AI extraction (`processTextFile`) already produces `YYYY-MM-DD`.
- **Legacy Data**: Data stored before this convention may exist in other formats. A migration script should be executed if legacy data must be sanitized to comply with the new format.
    - **Migration Tool**: A script is available at `scripts/migrateDates.js` to perform a one-time normalization of `drawDate` fields, moving the original value to `secondaryDrawDate` and setting `drawDate` to `YYYY-MM-DD`.
