---
type: concept
---

# Database Schema

The application uses MongoDB as its primary datastore, interacting via the `mongoose` ODM.

## Collection: `DrawResult`

The `DrawResult` model stores the parsed lottery data. See [Database Migrations](./database-migrations.md) for details on date formatting policies.

### Fields

| Field | Type | Description |
| :--- | :--- | :--- |
| `drawDate` | `String` | Unique date identifier (Format: "YYYY-MM-DD"). |
| `secondaryDrawDate` | `String` | Original human-readable format (Format: "Weekday DD Mon YYYY"). |
| `winningNumbers` | `Array<Number>` | Parsed integer array of winning numbers. |
| `prizeDivisions` | `Array<Object>` | Payout details including `division`, `matches`, `winners`, `prize.amount`, `prize.currency`. |
| `updatedAt` | `Date` | Timestamp of the last record update. |

### Indexing

- `drawDate` is defined with `{ unique: true }` to ensure no duplicate entries per date and to optimize lookups for upsert operations.
