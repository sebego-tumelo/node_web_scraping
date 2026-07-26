---
type: concept
title: Background Task Status Tracking
---

# Background Task Status Tracking

To handle long-running operations like AI file extraction without blocking HTTP requests, the API uses an asynchronous polling pattern.

## Workflow
1.  **Initiation**: The client sends a `POST` request to `/api/upload`.
2.  **Acknowledgment**: The server immediately returns a `202 Accepted` response containing a unique `jobId`.
3.  **Background Processing**: The server processes the file asynchronously. The status is updated in an in-memory `jobStatuses` object.
4.  **Polling**: The client periodically sends `GET` requests to `/api/upload/status/:jobId` to check the progress.
5.  **Completion/Failure**: The status endpoint returns either `processing`, `completed`, or `failed` with relevant details.

## Implementation Details
- **Storage**: Currently implemented using a simple in-memory object (`jobStatuses`) in `routes/api.js`.
- **Note**: Since it is in-memory, if the server restarts, all pending `jobId` statuses will be lost. If persistence is required, this should be migrated to a database collection.
