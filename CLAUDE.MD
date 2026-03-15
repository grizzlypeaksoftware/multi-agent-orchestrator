Building a Multi-Agent Orchestrator in Node.js — coordinating specialized agents with a router agent


I want to write a book about this subject, but this will be the code for the book. We're creating the repo here that will be publicly shared that demonstrates how to do this.

Use pure JavaScript (.js) — no TypeScript — to keep the code accessible to the widest audience.

Use the OpenAI SDK (openai npm package) for the LLM interface — the OpenAI chat completions API
is the de facto standard and works with OpenAI, Azure, Ollama, LM Studio, Groq, Together AI, etc.
Model is configurable via MODEL env var (defaults to gpt-4o).