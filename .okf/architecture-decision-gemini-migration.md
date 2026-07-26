---
type: architecture-decision
---

# Architecture Decision: Migration to Gemini API

## Context
The AI extraction process for lottery results was previously using the Ollama SDK (specifically `gemma4:31b` via a free-tier shared host). This resulted in high latency (often > 1 minute per file), making the API unresponsive.

## Decision
Migrate the AI extraction service from the Ollama SDK to the Google Generative AI SDK (`@google/generative-ai`), specifically utilizing the `gemini-1.5-flash` model.

## Reasoning
1. **Performance**: Gemini 1.5 Flash is designed for high-throughput, low-latency applications. It provides significantly faster inference compared to the large `gemma:31b` model running on shared infrastructure.
2. **Reliability**: Managed APIs (Gemini) provide dedicated, reliable inference capacity compared to shared free-tier Ollama instances, eliminating queuing and contention issues.
3. **Structured Output**: Gemini provides robust, natively supported JSON structured output modes, reducing the need for complex prompt engineering and post-processing.
