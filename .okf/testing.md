---
type: methodology
---

# Testing Strategy

The project utilizes Jest for unit and integration testing.

## Scraper Testing

Testing of scraping logic is performed by isolating the parsing logic using static HTML fixtures.

1.  **Fixtures**: HTML files representing the structure of the target website are stored in `tests/fixtures/`.
2.  **Mocking**: External dependencies (like `axios`) are mocked using `jest.unstable_mockModule` to prevent network requests.
3.  **Assertion**: The `scrapePage` function is executed against these fixtures to ensure the parser correctly extracts data and handles pagination.

To run tests:
```bash
npm test
```
