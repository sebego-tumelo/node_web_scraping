---
type: concept
---

# Database Schema

The application uses MongoDB as its primary datastore, interacting via the `mongoose` ODM.

## Collection: `DrawResult`

The `DrawResult` model stores the parsed lottery data.

### Fields

| Field | Type | Description |
| :--- | :--- | :--- |
| `drawDate` | `String` | Unique date identifier (Format: "YYYY-MM-DD"). |
| `winningNumbers` | `Array<Number>` | Parsed integer array of winning numbers. |
| `winningNumbersRaw` | `String` | Raw string representation of winning numbers. |
| `topPrize` | `String` | Prize information. |
| `winners` | `String` | Number or description of winners. |
| `details` | `String` | Additional result details. |
| `updatedAt` | `Date` | Timestamp of the last record update. |

### Indexing

- `drawDate` is defined with `{ unique: true }` to ensure no duplicate entries per date and to optimize lookups for upsert operations.
