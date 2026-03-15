# Book Proposal: Building a Multi-Agent Orchestrator in Node.js

## Title
**Building a Multi-Agent Orchestrator in Node.js: Coordinating Specialized Agents with a Router Agent**

## Subtitle Options
- Coordinating Specialized Agents with a Router Agent
- Design, Build, and Deploy Production Multi-Agent Systems
- A Practical Guide to Agent Coordination, Routing, and Tool Use

---

## Overview

**Genre:** AI & Technology (Technical / Developer-focused)
**Target Length:** 40,000-50,000 words
**Target Price:** $5.99
**Series Connection:** Complements *Build Your Own AI Agent From Scratch* (Python) — this is the Node.js counterpart, focused on multi-agent orchestration rather than single-agent fundamentals
**Companion Repository:** GitHub repo with complete, runnable source code for every chapter

---

## Premise

Single-agent systems hit a ceiling fast. Ask one agent to handle customer support, code generation, data analysis, and calendar management, and you get a system prompt the size of a novel and results that degrade with every new capability you bolt on. The answer is not a bigger agent — it is multiple specialized agents coordinated by a router that knows which agent to call, when to call it, and how to stitch the results together.

Multi-agent orchestration is where AI application development is heading, but most developers are stuck on the conceptual level. They have read the blog posts. They have seen the diagrams with arrows between boxes labeled "Planner Agent" and "Executor Agent." What they have not seen is a complete, working system they can read, run, modify, and deploy.

This book builds that system from scratch in Node.js. Not a toy demo — a production-grade orchestrator with a router agent that classifies incoming requests, specialized agents that handle specific domains (research, code generation, data analysis, writing), a shared memory layer, tool integration, error handling, streaming responses, and observability. Every chapter produces working code. Every pattern is demonstrated with real implementations. By the end, the reader has both the conceptual understanding and a running codebase they can adapt to their own use cases.

The book uses the Anthropic Claude API as the primary LLM provider, with the architecture designed to be model-agnostic. Readers will work with the official Anthropic SDK (`@anthropic-ai/sdk`) and build patterns that transfer to any model provider.

---

## Target Audience

- Node.js developers building AI-powered applications who have outgrown single-agent patterns
- Backend engineers tasked with building internal AI tools that handle multiple domains
- Technical founders and senior engineers evaluating multi-agent architectures for their products
- Developers familiar with basic LLM API usage who want to level up to production multi-agent systems
- Python developers comfortable reading Node.js who want exposure to the JavaScript/TypeScript agent ecosystem

**Prerequisites:** Working knowledge of Node.js (async/await, modules, HTTP), basic familiarity with LLM APIs (making a completion call, understanding messages and roles). No prior agent framework experience required.

---

## Key Themes

### 1. Agents Are Software, Not Magic
An agent is a loop: observe, decide, act, repeat. Stripping away the hype reveals familiar software engineering patterns — routing, delegation, state management, error handling. This book treats agents as software components, not mystical entities.

### 2. Specialization Beats Generalization
A focused agent with a tight system prompt, specific tools, and a bounded domain will outperform a general-purpose agent every time. The orchestrator pattern lets each agent be excellent at one thing rather than mediocre at everything.

### 3. The Router Is the Product
In a multi-agent system, the router agent — the one that decides which specialist to invoke — is the most important component. Get routing wrong and nothing else matters. The book dedicates significant attention to routing strategies: intent classification, confidence scoring, fallback chains, and multi-step routing.

### 4. Memory Is Architecture
How agents share context — conversation history, intermediate results, user preferences, task state — determines whether a multi-agent system feels coherent or schizophrenic. The book covers shared memory stores, context windows, summarization strategies, and session management.

### 5. Production Means Error Handling
The demo works on the happy path. Production works on every path. The book covers retry logic, graceful degradation, timeout management, cost controls, rate limiting, and what to do when an agent hallucinates, loops, or refuses.

### 6. Build From Scratch, Then Abstract
The book starts with raw API calls and builds upward. Frameworks and SDKs are introduced after the reader understands what they abstract. This ensures the reader can debug, extend, and replace any layer of the system.

---

## Chapter Outline

### Part I: Foundations

**Chapter 1: Why Multi-Agent?**
- The limitations of single-agent systems at scale
- When to use one agent vs. many: the decision framework
- Architectural patterns: router-delegate, pipeline, debate, supervisor
- What we are building: a tour of the complete orchestrator

**Chapter 2: The Agent Loop**
- Anatomy of an agent: system prompt, tools, memory, loop
- Building a minimal agent with the Anthropic SDK
- The observe-decide-act cycle in code
- Tool use: defining, calling, and processing tool results
- Streaming responses for real-time output

**Chapter 3: Tool Design for Agents**
- Designing tool schemas that agents can reliably use
- Parameter validation and error surfaces
- Tool categories: retrieval, mutation, computation, external API
- Building a tool registry with dynamic registration
- Testing tools independently before giving them to agents

### Part II: The Orchestrator

**Chapter 4: The Router Agent**
- Intent classification: how the router decides which agent to call
- Building a routing prompt that scales with agent count
- Confidence scoring and ambiguity handling
- Fallback chains: what happens when routing fails
- Multi-step routing: requests that need more than one agent

**Chapter 5: Specialized Agents**
- Designing agent boundaries: what goes in one agent vs. two
- Building the research agent: web search, summarization, citation
- Building the code agent: generation, review, explanation
- Building the data agent: structured queries, analysis, visualization
- Building the writing agent: drafting, editing, formatting
- Agent configuration: prompts, tools, temperature, and constraints

**Chapter 6: The Orchestration Layer**
- Wiring agents together: the coordinator class
- Request lifecycle: receive, route, delegate, collect, respond
- Sequential vs. parallel agent execution
- Agent-to-agent communication: when one agent needs another
- Managing the conversation thread across agent boundaries

**Chapter 7: Shared Memory and Context**
- The context problem: what each agent knows and does not know
- Shared memory store: in-memory, SQLite, Redis
- Conversation history management and window strategies
- Summarization for long conversations
- User profiles and preference persistence
- Task state: tracking multi-step operations across agents

### Part III: Production

**Chapter 8: Error Handling and Resilience**
- What goes wrong: hallucination, loops, refusals, timeouts, rate limits
- Retry strategies with exponential backoff
- Circuit breakers for failing agents
- Graceful degradation: serving partial results when an agent fails
- Cost controls: token budgets, request limits, spending caps
- Logging and alerting for agent failures

**Chapter 9: Streaming and Real-Time Interaction**
- Server-Sent Events for streaming agent responses
- Streaming through the router: showing which agent is working
- Progress indicators for multi-step operations
- Cancellation: stopping an agent mid-execution
- WebSocket alternatives for bidirectional communication

**Chapter 10: Observability and Debugging**
- Tracing a request through the orchestrator
- Structured logging: what to log at each layer
- Token usage tracking and cost attribution per agent
- Latency measurement and bottleneck identification
- Building a debug dashboard for agent interactions
- Replay: re-running a request through the system for debugging

**Chapter 11: Testing Multi-Agent Systems**
- Unit testing individual agents with mocked LLM responses
- Integration testing the routing layer
- End-to-end testing with recorded interactions
- Evaluation: measuring agent quality beyond pass/fail
- Regression testing: ensuring new agents do not break existing routing
- Load testing and performance benchmarks

**Chapter 12: Deployment and Operations**
- Packaging the orchestrator as a deployable service
- Environment configuration and secrets management
- Docker containerization
- Health checks and readiness probes
- Scaling strategies: horizontal scaling, agent pool management
- Monitoring in production: dashboards, alerts, SLOs

### Part IV: Advanced Patterns

**Chapter 13: Advanced Routing**
- Semantic routing with embeddings
- Learned routing: using past interactions to improve classification
- Hierarchical routing: sub-routers for agent clusters
- Dynamic agent registration: adding agents at runtime
- A/B testing agent versions

**Chapter 14: Agent Collaboration Patterns**
- Chain of thought across agents: planning agent → execution agent
- Critic pattern: one agent reviews another's output
- Consensus: multiple agents answer, router selects the best
- Human-in-the-loop: escalation and approval workflows
- Fan-out/fan-in: parallel agents with result aggregation

**Chapter 15: Building Your Own Orchestrator**
- Extending the system with custom agents
- Integrating with existing applications via API
- Adding authentication and multi-tenancy
- Performance optimization and caching strategies
- Where to go next: frameworks, papers, and production systems worth studying

### Appendices

**Appendix A: Complete API Reference**
- Orchestrator class API
- Agent configuration schema
- Tool definition format
- Memory store interface
- Router configuration options

**Appendix B: The Anthropic SDK Quick Reference**
- Message creation, streaming, tool use
- Error types and handling
- Rate limits and best practices
- Model selection guidance

**Appendix C: Companion Repository Guide**
- Repository structure and setup instructions
- Running the examples
- Environment configuration
- Contributing and extending

---

## Companion Repository

### Purpose
The book is paired with a public GitHub repository containing complete, runnable source code for every chapter. This is not pseudocode or fragments — it is a working multi-agent orchestrator that readers can clone, run, and modify.

### Repository Guidelines

**Structure:**
```
multi-agent-orchestrator/
├── README.md                     # Setup, overview, link to book
├── package.json
├── .env.example                  # Required env vars (ANTHROPIC_API_KEY, etc.)
├── tsconfig.json                 # TypeScript configuration
├── docker-compose.yml            # Optional: Redis, monitoring stack
├── Dockerfile
│
├── src/
│   ├── index.ts                  # Entry point / demo runner
│   ├── orchestrator/
│   │   ├── orchestrator.ts       # Main coordinator class
│   │   ├── router.ts             # Router agent implementation
│   │   ├── types.ts              # Shared type definitions
│   │   └── config.ts             # Configuration management
│   │
│   ├── agents/
│   │   ├── base-agent.ts         # Abstract base agent class
│   │   ├── research-agent.ts     # Web research specialist
│   │   ├── code-agent.ts         # Code generation/review
│   │   ├── data-agent.ts         # Data analysis specialist
│   │   ├── writing-agent.ts      # Writing/editing specialist
│   │   └── index.ts              # Agent registry
│   │
│   ├── tools/
│   │   ├── tool-registry.ts      # Dynamic tool management
│   │   ├── web-search.ts         # Web search tool
│   │   ├── file-operations.ts    # Read/write file tools
│   │   ├── code-execution.ts     # Sandboxed code runner
│   │   ├── database-query.ts     # Structured data queries
│   │   └── index.ts
│   │
│   ├── memory/
│   │   ├── memory-store.ts       # Abstract memory interface
│   │   ├── in-memory-store.ts    # Simple in-memory implementation
│   │   ├── sqlite-store.ts       # SQLite persistence
│   │   ├── redis-store.ts        # Redis for distributed deployments
│   │   └── summarizer.ts         # Context window management
│   │
│   ├── streaming/
│   │   ├── sse-handler.ts        # Server-Sent Events
│   │   └── stream-router.ts      # Route streams to client
│   │
│   ├── observability/
│   │   ├── logger.ts             # Structured logging
│   │   ├── tracer.ts             # Request tracing
│   │   ├── metrics.ts            # Token/cost/latency tracking
│   │   └── dashboard.ts          # Debug dashboard server
│   │
│   └── server/
│       ├── app.ts                # Express/Fastify HTTP server
│       ├── routes.ts             # API endpoints
│       └── middleware.ts         # Auth, rate limiting, etc.
│
├── tests/
│   ├── unit/
│   │   ├── router.test.ts
│   │   ├── agents/               # Per-agent unit tests
│   │   └── memory/               # Memory store tests
│   ├── integration/
│   │   ├── orchestrator.test.ts
│   │   └── routing.test.ts
│   └── fixtures/
│       └── recorded-responses/   # Mocked LLM responses for testing
│
├── examples/
│   ├── 01-single-agent/          # Chapter 2: minimal agent
│   ├── 02-tool-use/              # Chapter 3: agent with tools
│   ├── 03-router/                # Chapter 4: basic routing
│   ├── 04-multi-agent/           # Chapter 6: full orchestrator
│   ├── 05-memory/                # Chapter 7: shared context
│   ├── 06-streaming/             # Chapter 9: SSE streaming
│   ├── 07-observability/         # Chapter 10: tracing/logging
│   └── 08-advanced/              # Chapters 13-14: advanced patterns
│
├── scripts/
│   ├── setup.ts                  # First-run setup wizard
│   └── evaluate.ts               # Agent quality evaluation runner
│
└── docs/
    ├── API.md                    # Generated API documentation
    ├── ARCHITECTURE.md           # System design overview
    └── EXTENDING.md              # How to add custom agents
```

**Key Principles for the Repository:**

1. **Every example must run.** Clone, `npm install`, set `ANTHROPIC_API_KEY`, run. No broken imports, no missing dependencies, no configuration archaeology.

2. **Progressive complexity.** The `examples/` folder mirrors the book chapters. A reader at Chapter 4 should be able to run `examples/03-router/` without needing code from later chapters.

3. **TypeScript with escape hatches.** Written in TypeScript for type safety and self-documentation, but all examples should work with plain JavaScript by removing type annotations. Include a JS-compatible build.

4. **Minimal dependencies.** The Anthropic SDK, Express (or Fastify), and SQLite. Everything else is optional. No framework lock-in. Readers should understand every line of code between their application and the LLM.

5. **Tested.** Unit tests for core components. Integration tests for the orchestrator. Recorded LLM responses in fixtures so tests run without API calls and without cost.

6. **Documented inline.** Code comments explain the *why*, not the *what*. Link back to book chapters where a pattern is explained in depth.

7. **MIT licensed.** Readers can use the code in their own projects without restriction.

8. **Environment parity.** Works on macOS, Linux, and Windows. Docker option for full stack (Redis, monitoring). No platform-specific dependencies.

---

## Differentiation

### What Makes This Book Different

1. **Complete working system, not fragments.** The reader finishes with a deployable multi-agent orchestrator, not a collection of disconnected examples. The companion repo is a real codebase, not a graveyard of snippets.

2. **Node.js focus.** Most multi-agent content targets Python (LangChain, CrewAI, AutoGen). Node.js developers building production web services are underserved. This book meets them where they already work.

3. **Production-first.** Error handling, observability, testing, and deployment are not afterthoughts in the final chapter — they are woven throughout. The book builds production habits from Chapter 1.

4. **Framework-free, then framework-aware.** Everything is built from raw API calls first. Frameworks are discussed in context ("here is what LangChain does under the hood for this pattern") but the reader never depends on one.

5. **Router-centric architecture.** The router agent — the least discussed and most important component — gets dedicated attention. Most multi-agent content hand-waves routing as "the planner decides." This book treats routing as the engineering problem it actually is.

6. **Anthropic SDK native.** Uses the official `@anthropic-ai/sdk` and Claude's tool use capabilities natively. Not a wrapper around a wrapper around an API. Direct, idiomatic usage.

---

## Comparable Titles

- **Building LLM Powered Applications (Hagendorff)** — Broader scope, Python-focused, covers single-agent patterns. This book is narrower (multi-agent only) and deeper (full orchestrator implementation).
- **Build Your Own AI Agent From Scratch (Larson)** — Our own single-agent Python book. This is the natural next step: multiple agents, Node.js, production concerns.
- **AI Engineering (Chip Huyen)** — Excellent conceptual coverage but not a build-along. This book is hands-on from page one.
- **LangChain documentation / CrewAI docs** — Framework-specific. This book teaches the patterns that frameworks implement, so readers can use any framework (or none) with understanding.

---

## Author Fit

Shane Larson brings direct experience building multi-agent systems in production environments. As Domain Manager for Integration and Automation Engineering, he has designed and deployed agent architectures that coordinate multiple specialized AI systems handling real business processes. His experience with Node.js at enterprise scale — building platforms that handle hundreds of millions of API calls annually — means the production patterns in this book come from operational reality, not theory. He is also the author of *Build Your Own AI Agent From Scratch*, giving him a proven track record of teaching agent development in a practical, accessible way.

---

## Marketing Angles

- Target the Node.js/TypeScript developer community, which is significantly underserved in AI agent content compared to Python
- Position as the "after your first agent" book — the natural sequel for anyone who has built a basic chatbot or single-agent tool
- Strong companion repo drives organic discovery through GitHub stars and developer word-of-mouth
- Cross-promote with *Build Your Own AI Agent From Scratch* as the Node.js counterpart
- Content marketing through practical blog posts showing individual patterns (routing, memory, tool design) that link back to the full book
- Conference talk potential: "Multi-Agent Orchestration in Production" at Node.js and AI-focused events

---

## Priority Assessment

**Recommendation:** High Priority
**Rationale:**
- Multi-agent systems are the clear next wave of AI application development — the market is growing fast
- Node.js developers are underserved; most multi-agent content is Python-only
- Strong companion repo creates a distribution channel beyond Amazon
- Natural sequel positioning with our existing AI agent book
- Technical books with working code repositories have strong long-tail sales
- Aligns with the author's direct professional experience and credibility

---

*Proposal created: March 2026*
