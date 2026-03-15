# Building a Multi-Agent Orchestrator in Node.js

Companion code for the book **Building a Multi-Agent Orchestrator in Node.js: Coordinating Specialized Agents with a Router Agent**.

Every chapter produces working, runnable code. The orchestrator coordinates specialized agents (research, code, data, writing) through a router that classifies requests, delegates to the right agent, and stitches results together.

## Quick Start

```bash
# 1. Clone and install
git clone <repo-url>
cd multi-agent-orchestrator
npm install

# 2. Set up your API key (chapters 1-6 need it; 7-15 run without it)
cp .env.example .env
# Edit .env and add your OpenAI API key

# 3. Run any chapter demo
node chapters/08-error-handling/demo-resilient.js
node chapters/14-collaboration/demo-collaboration.js

# 4. Run all demos (no API key required)
npm run demo

# 5. Run tests
npm test
```

## Requirements

- **Node.js 20+**
- **OpenAI API key** (or any OpenAI-compatible endpoint — set `OPENAI_BASE_URL`)
- Chapters 7-15 run without an API key using simulated agents

## Project Structure

```
chapters/           # One directory per chapter — each is self-contained
  01-why-multi-agent/
  02-the-agent-loop/
  ...
  15-building-your-own/

src/                # Production-ready modules extracted from chapters
  agents/           # BaseAgent, specialized agents, registry
  orchestrator/     # Router, orchestrator, config
  memory/           # InMemoryStore, SQLiteStore, Summarizer
  observability/    # Tracer, Metrics

shared/             # Shared utilities (OpenAI client, env, logger)
scripts/            # Run-all-demos script
```

## Chapter Guide

### Part I: Foundations

| Ch | Topic | Files | API Key? |
|----|-------|-------|----------|
| 1 | Why Multi-Agent? | `single-agent-ceiling.js`, `multi-agent-preview.js` | Yes |
| 2 | The Agent Loop | `minimal-agent.js`, `agent-loop.js`, `tool-use-basics.js`, `streaming-basics.js` | Yes |
| 3 | Tool Design | `tool-schema-examples.js`, `tool-registry.js`, `tool-categories.js`, `agent-with-tools.js` | Yes |

### Part II: The Orchestrator

| Ch | Topic | Files | API Key? |
|----|-------|-------|----------|
| 4 | The Router Agent | `basic-router.js`, `confidence-scoring.js`, `fallback-chain.js`, `multi-step-routing.js` | Yes |
| 5 | Specialized Agents | `research-agent.js`, `code-agent.js`, `data-agent.js`, `writing-agent.js`, `demo.js` | Yes |
| 6 | The Orchestration Layer | `sequential-execution.js`, `parallel-execution.js`, `orchestrator.js` | Yes |
| 7 | Shared Memory | `in-memory-store.js`, `sqlite-store.js`, `context-window.js`, `user-profiles.js`, `task-state.js` | No |

### Part III: Production

| Ch | Topic | Files | API Key? |
|----|-------|-------|----------|
| 8 | Error Handling | `retry-strategies.js`, `circuit-breaker.js`, `graceful-degradation.js`, `cost-controls.js`, `rate-limiter.js` | No |
| 9 | Streaming | `sse-server.js`, `cancellation.js`, `websocket-alt.js`, `progress-indicators.js` | No* |
| 10 | Observability | `request-tracing.js`, `structured-logging.js`, `cost-attribution.js`, `latency-tracking.js`, `request-replay.js` | No |
| 11 | Testing | `test-agents.js`, `test-router.js`, `test-e2e.js`, `evaluation.js`, `load-test.js` | No |
| 12 | Deployment | `env-config.js`, `health-checks.js`, `scaling-strategies.js`, `monitoring.js`, `Dockerfile` | No |

### Part IV: Advanced Patterns

| Ch | Topic | Files | API Key? |
|----|-------|-------|----------|
| 13 | Advanced Routing | `semantic-routing.js`, `learned-routing.js`, `hierarchical-routing.js`, `dynamic-registration.js`, `ab-testing.js` | No |
| 14 | Collaboration | `chain-of-thought.js`, `critic-pattern.js`, `consensus.js`, `human-in-the-loop.js`, `fan-out-fan-in.js` | No |
| 15 | Building Your Own | `custom-agents.js`, `api-integration.js`, `auth-multi-tenant.js`, `caching.js`, `demo-full-system.js` | No |

\* `sse-server.js` and `stream-router.js` need an API key; standalone demos don't.

## Running Demos

Each chapter has a standalone demo that combines that chapter's concepts:

```bash
# Chapter demos (no API key needed, chapters 7-15)
node chapters/08-error-handling/demo-resilient.js
node chapters/09-streaming/demo-streaming.js
node chapters/10-observability/demo-observability.js
node chapters/12-deployment/demo-deployment.js
node chapters/13-advanced-routing/demo-advanced-routing.js
node chapters/14-collaboration/demo-collaboration.js
node chapters/15-building-your-own/demo-full-system.js
```

Run the full test suite:

```bash
# 17 tests: 5 agent unit + 6 router integration + 6 E2E
npm test

# All 48 no-API demos
npm run demo

# All demos including API-dependent ones
npm run demo:all
```

## Configuration

Set these in `.env` or as environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | — | Your API key |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Point at any compatible provider (Azure, Ollama, LM Studio, Groq) |
| `MODEL` | `gpt-4o` | Model to use for all agents |

## Design Decisions

- **Pure JavaScript** — no TypeScript, no build step. Run files directly with `node`.
- **OpenAI SDK interface** — uses the `openai` npm package for broadest compatibility with OpenAI-compatible APIs.
- **ES Modules** — `import`/`export` throughout, `"type": "module"` in all package.json files.
- **No frameworks** — builds from raw API calls up. Every abstraction is implemented and visible.
- **Self-contained chapters** — each chapter directory runs independently. Copy a chapter into your project and it works.

## License

MIT
