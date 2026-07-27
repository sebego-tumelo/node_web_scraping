---
type: deployment
---

# Deployment Guide: Render

This project is configured to be deployed on [Render](https://render.com) as the `node_web_scraping` service.

## Prerequisites

1.  A MongoDB Atlas instance.
2.  A Render account.

## Environment Variables

The following environment variables must be configured in your Render service settings:

| Variable | Description |
| :--- | :--- |
| `MONGODB_URI` | The connection string for your MongoDB Atlas database. |
| `PORT` | The port the application should listen on (defaults to 3000). |

## Automated Deployment

This project includes a `render.yaml` blueprint file.
1.  Connect your GitHub repository to Render.
2.  Go to **Blueprints** in your Render dashboard.
3.  Click **New Blueprint Instance** and select your repository.
4.  Render will automatically configure the service based on `render.yaml`.
5.  After deployment, you must set the `MONGODB_URI` in the **Environment** section of the Render service dashboard.
