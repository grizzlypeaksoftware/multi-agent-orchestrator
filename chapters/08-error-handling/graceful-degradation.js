/**
 * Chapter 8: Graceful Degradation
 *
 * When an agent fails, don't crash — serve a partial result or a fallback.
 * Better to give the user something useful than nothing at all.
 *
 * Run: node graceful-degradation.js
 */

/**
 * Execute with a fallback: try the primary function, fall back on error.
 */
export async function withFallback(primary, fallback, { onFallback } = {}) {
  try {
    return await primary();
  } catch (err) {
    if (onFallback) onFallback(err);
    return fallback(err);
  }
}

/**
 * Execute with a timeout: reject if the function takes too long.
 */
export async function withTimeout(fn, timeoutMs, { onTimeout } = {}) {
  return Promise.race([
    fn(),
    new Promise((_, reject) => {
      setTimeout(() => {
        const err = new Error(`Operation timed out after ${timeoutMs}ms`);
        err.code = 'TIMEOUT';
        if (onTimeout) onTimeout(err);
        reject(err);
      }, timeoutMs);
    }),
  ]);
}

/**
 * Execute multiple agents in parallel with partial results.
 * Returns results from whichever agents succeed, even if some fail.
 */
export async function collectPartial(tasks) {
  const results = await Promise.allSettled(tasks.map((t) => t.fn()));

  return results.map((r, i) => ({
    agent: tasks[i].name,
    status: r.status,
    result: r.status === 'fulfilled' ? r.value : null,
    error: r.status === 'rejected' ? r.reason.message : null,
  }));
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('GRACEFUL DEGRADATION');
  console.log('Fail gracefully — partial results beat no results');
  console.log('='.repeat(60));
  console.log();

  // Fallback demo
  console.log('--- Fallback ---');
  const result1 = await withFallback(
    async () => { throw new Error('Research agent unavailable'); },
    (err) => `Sorry, I couldn't complete the research (${err.message}). Here's what I know from my training data: Multi-agent systems coordinate multiple specialized AI agents...`,
    { onFallback: (err) => console.log(`  Primary failed: ${err.message}`) }
  );
  console.log(`  Result: ${result1.substring(0, 100)}...`);
  console.log();

  // Timeout demo
  console.log('--- Timeout ---');
  try {
    await withTimeout(
      () => new Promise((r) => setTimeout(r, 5000)), // Slow operation
      1000,
      { onTimeout: (err) => console.log(`  ${err.message}`) }
    );
  } catch (err) {
    const fallback = await withFallback(
      async () => { throw err; },
      () => 'Operation took too long. Please try a simpler query.',
    );
    console.log(`  Fallback: ${fallback}`);
  }
  console.log();

  // Partial results demo
  console.log('--- Partial Results (3 agents, 1 fails) ---');
  const partial = await collectPartial([
    {
      name: 'research',
      fn: async () => 'Found 5 articles about multi-agent systems',
    },
    {
      name: 'code',
      fn: async () => { throw new Error('Code agent timed out'); },
    },
    {
      name: 'writing',
      fn: async () => 'Drafted a 200-word summary of the findings',
    },
  ]);

  for (const r of partial) {
    if (r.status === 'fulfilled') {
      console.log(`  ✓ [${r.agent}] ${r.result}`);
    } else {
      console.log(`  ✗ [${r.agent}] Failed: ${r.error}`);
    }
  }

  const succeeded = partial.filter((r) => r.status === 'fulfilled');
  console.log(`\n  ${succeeded.length}/${partial.length} agents succeeded — serving partial results`);
}

demo().catch(console.error);
