/**
 * Chapter 15: Full System Demo
 *
 * Brings together everything from the book:
 * Custom agents, auth, caching, and the orchestrator pipeline.
 *
 * Run: node demo-full-system.js
 */

import { CustomAgent } from './custom-agents.js';
import { TenantManager } from './auth-multi-tenant.js';
import { ResponseCache, CachedLLM } from './caching.js';

async function demo() {
  console.log('='.repeat(60));
  console.log('FULL SYSTEM DEMO');
  console.log('Custom Agents + Auth + Caching + Orchestration');
  console.log('='.repeat(60));
  console.log();

  // --- 1. Setup tenant ---
  console.log('--- 1. Multi-Tenant Setup ---');
  const tenants = new TenantManager();
  const { tenantId, apiKey } = tenants.createTenant({ name: 'Demo User', plan: 'pro' });
  console.log(`  Tenant: ${tenantId}`);
  console.log(`  Plan: pro (1000 req/day, 500k tokens)`);
  console.log();

  // --- 2. Register custom agents ---
  console.log('--- 2. Custom Agents ---');
  const agents = [
    new CustomAgent({
      name: 'research',
      description: 'Factual Q&A',
      systemPrompt: 'You are a research specialist.',
      temperature: 0.3,
    }),
    new CustomAgent({
      name: 'code',
      description: 'Code generation',
      systemPrompt: 'You are a code specialist.',
      temperature: 0.2,
    }),
    new CustomAgent({
      name: 'writing',
      description: 'Prose and content',
      systemPrompt: 'You are a writing specialist.',
      temperature: 0.7,
    }),
  ];
  console.log(`  Registered: ${agents.map((a) => a.name).join(', ')}`);
  console.log();

  // --- 3. Setup caching ---
  console.log('--- 3. Response Cache ---');
  const cache = new ResponseCache({ maxSize: 500, ttlMs: 300000 });
  let apiCalls = 0;

  const llm = new CachedLLM({
    cache,
    llmCall: async (messages) => {
      apiCalls++;
      await new Promise((r) => setTimeout(r, 50));
      const query = messages[messages.length - 1]?.content || '';
      return {
        content: `Processed: ${query}`,
        tokens: 100 + Math.floor(Math.random() * 200),
      };
    },
  });
  console.log('  Cache initialized (500 entries, 5min TTL)');
  console.log();

  // --- 4. Process requests ---
  console.log('--- 4. Processing Requests ---');

  const requests = [
    { message: 'What is quicksort?', agent: 'research' },
    { message: 'Write a sort function', agent: 'code' },
    { message: 'What is quicksort?', agent: 'research' }, // Cache hit
    { message: 'Edit this paragraph', agent: 'writing' },
    { message: 'Write a sort function', agent: 'code' },  // Cache hit
    { message: 'Explain binary search', agent: 'research' },
  ];

  for (const req of requests) {
    // Authenticate
    const auth = tenants.authenticate(apiKey);
    if (!auth) {
      console.log(`  ✗ Authentication failed`);
      continue;
    }

    // Check limits
    const limits = tenants.checkLimits(tenantId);
    if (!limits.allowed) {
      console.log(`  ✗ ${limits.reason}`);
      continue;
    }

    // Route (simple keyword matching for demo)
    const agent = agents.find((a) => a.name === req.agent) || agents[0];

    // Process with caching
    const messages = [{ role: 'user', content: req.message }];
    const result = await llm.call(messages, { temperature: agent.temperature });

    // Record usage
    tenants.recordUsage(tenantId, { tokens: result.tokens || 100 });

    const icon = result.fromCache ? '⚡' : '🌐';
    console.log(`  ${icon} [${agent.name}] "${req.message}" → ${result.tokens} tokens`);
  }

  console.log();

  // --- 5. Reports ---
  console.log('--- 5. Reports ---');

  const usage = tenants.getUsage(tenantId);
  console.log(`  Tenant: ${usage.name} (${usage.plan})`);
  console.log(`  Requests: ${usage.usage.requests}/${usage.limits.maxRequestsPerDay}`);
  console.log(`  Tokens: ${usage.usage.tokens}/${usage.limits.maxTokensPerDay}`);

  const cacheStats = cache.getStats();
  console.log(`  Cache: ${cacheStats.hitRate} hit rate (${cacheStats.hits} hits, ${cacheStats.misses} misses)`);
  console.log(`  API calls saved: ${requests.length - apiCalls}`);

  console.log();
  console.log('--- What We Built ---');
  console.log('  Chapter 1-2:   Agent loop fundamentals');
  console.log('  Chapter 3:     Tool design and registry');
  console.log('  Chapter 4:     Router with confidence scoring');
  console.log('  Chapter 5:     Specialized agents (research, code, data, writing)');
  console.log('  Chapter 6:     Event-driven orchestration layer');
  console.log('  Chapter 7:     Shared memory and context management');
  console.log('  Chapter 8:     Resilience (retry, circuit breaker, rate limiting)');
  console.log('  Chapter 9:     Streaming and real-time (SSE, WebSocket, progress)');
  console.log('  Chapter 10:    Observability (tracing, logging, cost tracking)');
  console.log('  Chapter 11:    Testing (unit, integration, E2E, load)');
  console.log('  Chapter 12:    Deployment (Docker, health checks, scaling)');
  console.log('  Chapter 13:    Advanced routing (semantic, learned, hierarchical)');
  console.log('  Chapter 14:    Collaboration (chain, critic, consensus, fan-out)');
  console.log('  Chapter 15:    Building your own (custom agents, auth, caching)');
}

demo().catch(console.error);
