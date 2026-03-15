/**
 * Chapter 15: Performance Optimization and Caching
 *
 * Cache LLM responses to reduce cost and latency for repeated queries.
 * Strategies: exact match, semantic similarity, TTL expiration.
 *
 * Run: node caching.js
 */

import { createHash } from 'crypto';

/**
 * LLM response cache with TTL and hit/miss tracking.
 */
export class ResponseCache {
  constructor({ maxSize = 1000, ttlMs = 3600000 } = {}) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.ttlMs = ttlMs;
    this.stats = { hits: 0, misses: 0, evictions: 0 };
  }

  /**
   * Generate a cache key from the request.
   */
  _key(messages, options = {}) {
    const content = JSON.stringify({ messages, model: options.model, temperature: options.temperature });
    return createHash('sha256').update(content).digest('hex').slice(0, 16);
  }

  /**
   * Get a cached response.
   */
  get(messages, options) {
    const key = this._key(messages, options);
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check TTL
    if (Date.now() - entry.timestamp > this.ttlMs) {
      this.cache.delete(key);
      this.stats.misses++;
      this.stats.evictions++;
      return null;
    }

    this.stats.hits++;
    entry.accessCount++;
    return entry.response;
  }

  /**
   * Store a response in the cache.
   */
  set(messages, options, response) {
    const key = this._key(messages, options);

    // Evict if at capacity (LRU-like: remove oldest)
    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
      this.stats.evictions++;
    }

    this.cache.set(key, {
      response,
      timestamp: Date.now(),
      accessCount: 0,
    });
  }

  /**
   * Get cache performance stats.
   */
  getStats() {
    const total = this.stats.hits + this.stats.misses;
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: total > 0 ? `${Math.round((this.stats.hits / total) * 100)}%` : 'N/A',
      evictions: this.stats.evictions,
    };
  }

  /**
   * Clear the cache.
   */
  clear() {
    this.cache.clear();
  }
}

/**
 * Cached LLM wrapper: checks cache before calling the API.
 */
export class CachedLLM {
  constructor({ cache, llmCall }) {
    this.cache = cache;
    this.llmCall = llmCall;
  }

  async call(messages, options = {}) {
    // Skip cache for high temperature (creative) requests
    if (options.temperature > 0.5) {
      return this.llmCall(messages, options);
    }

    // Check cache
    const cached = this.cache.get(messages, options);
    if (cached) {
      return { ...cached, fromCache: true };
    }

    // Call LLM
    const response = await this.llmCall(messages, options);

    // Cache the response
    this.cache.set(messages, options, response);

    return { ...response, fromCache: false };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('CACHING');
  console.log('Cache LLM responses to reduce cost and latency');
  console.log('='.repeat(60));
  console.log();

  const cache = new ResponseCache({ maxSize: 100, ttlMs: 5000 });

  let apiCallCount = 0;
  const cachedLLM = new CachedLLM({
    cache,
    llmCall: async (messages, options) => {
      apiCallCount++;
      await new Promise((r) => setTimeout(r, 200)); // Simulate API latency
      return {
        content: `Response to: ${messages[messages.length - 1]?.content}`,
        tokens: 150,
      };
    },
  });

  // Make requests — some repeated
  const queries = [
    'What is quicksort?',
    'Explain binary search',
    'What is quicksort?',         // Cache hit!
    'Explain binary search',      // Cache hit!
    'What is quicksort?',         // Cache hit!
    'How does a hash table work?',
    'Explain binary search',      // Cache hit!
  ];

  console.log('--- Requests ---');
  for (const query of queries) {
    const messages = [{ role: 'user', content: query }];
    const start = Date.now();
    const result = await cachedLLM.call(messages, { temperature: 0.2 });
    const latency = Date.now() - start;

    console.log(
      `  ${result.fromCache ? '⚡ CACHE' : '🌐 API  '} ` +
      `"${query}" (${latency}ms)`
    );
  }

  console.log('\n--- Cache Stats ---');
  console.log(JSON.stringify(cache.getStats(), null, 2));
  console.log(`  API calls made: ${apiCallCount} (saved ${queries.length - apiCallCount} calls)`);

  // Show TTL expiration
  console.log('\n--- TTL Expiration (5s) ---');
  console.log('  Waiting for cache entries to expire...');
  await new Promise((r) => setTimeout(r, 5100));

  const result = await cachedLLM.call(
    [{ role: 'user', content: 'What is quicksort?' }],
    { temperature: 0.2 }
  );
  console.log(`  After TTL: ${result.fromCache ? 'CACHE (unexpected!)' : 'API (cache expired, re-fetched)'}`);
  console.log(`  Final stats: ${JSON.stringify(cache.getStats())}`);
}

if (process.argv[1]?.endsWith('caching.js')) {
  demo().catch(console.error);
}
