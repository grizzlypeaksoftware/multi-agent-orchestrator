/**
 * Chapter 10: Cost Attribution
 *
 * Track token usage and cost per agent, per session, and per request.
 * Answers: "Which agent costs the most?" and "How much did this session cost?"
 *
 * Run: node cost-attribution.js
 */

/**
 * Tracks costs across agents and sessions with detailed attribution.
 */
export class CostAttributor {
  constructor({
    costPerInputToken = 0.0000025,
    costPerOutputToken = 0.00001,
  } = {}) {
    this.pricing = { costPerInputToken, costPerOutputToken };
    this.records = [];
  }

  /**
   * Record a completed LLM call.
   */
  record({ requestId, sessionId, agent, model, promptTokens, completionTokens, latencyMs }) {
    const cost =
      promptTokens * this.pricing.costPerInputToken +
      completionTokens * this.pricing.costPerOutputToken;

    const entry = {
      timestamp: Date.now(),
      requestId,
      sessionId,
      agent,
      model,
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
      cost,
      latencyMs,
    };

    this.records.push(entry);
    return entry;
  }

  /**
   * Get cost breakdown by agent.
   */
  byAgent() {
    const breakdown = {};
    for (const r of this.records) {
      if (!breakdown[r.agent]) {
        breakdown[r.agent] = { calls: 0, totalTokens: 0, totalCost: 0, avgLatency: 0 };
      }
      const b = breakdown[r.agent];
      b.calls++;
      b.totalTokens += r.totalTokens;
      b.totalCost += r.cost;
      b.avgLatency = ((b.avgLatency * (b.calls - 1)) + (r.latencyMs || 0)) / b.calls;
    }

    // Format costs
    for (const agent of Object.keys(breakdown)) {
      breakdown[agent].totalCost = +breakdown[agent].totalCost.toFixed(6);
      breakdown[agent].avgLatency = Math.round(breakdown[agent].avgLatency);
    }

    return breakdown;
  }

  /**
   * Get cost breakdown by session.
   */
  bySession() {
    const breakdown = {};
    for (const r of this.records) {
      if (!breakdown[r.sessionId]) {
        breakdown[r.sessionId] = { calls: 0, totalTokens: 0, totalCost: 0, agents: new Set() };
      }
      const b = breakdown[r.sessionId];
      b.calls++;
      b.totalTokens += r.totalTokens;
      b.totalCost += r.cost;
      b.agents.add(r.agent);
    }

    // Convert sets and format
    for (const session of Object.keys(breakdown)) {
      breakdown[session].agents = Array.from(breakdown[session].agents);
      breakdown[session].totalCost = +breakdown[session].totalCost.toFixed(6);
    }

    return breakdown;
  }

  /**
   * Get total cost summary.
   */
  summary() {
    const total = this.records.reduce((sum, r) => sum + r.cost, 0);
    const totalTokens = this.records.reduce((sum, r) => sum + r.totalTokens, 0);

    return {
      totalCalls: this.records.length,
      totalTokens,
      totalCost: `$${total.toFixed(4)}`,
      avgCostPerCall: `$${(total / (this.records.length || 1)).toFixed(4)}`,
      avgTokensPerCall: Math.round(totalTokens / (this.records.length || 1)),
    };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('COST ATTRIBUTION');
  console.log('Track spending per agent, session, and request');
  console.log('='.repeat(60));
  console.log();

  const costs = new CostAttributor();

  // Simulate usage from two sessions
  const usage = [
    { requestId: 'r1', sessionId: 'user-1', agent: 'research', model: 'gpt-4o', promptTokens: 500, completionTokens: 800, latencyMs: 1200 },
    { requestId: 'r2', sessionId: 'user-1', agent: 'code', model: 'gpt-4o', promptTokens: 600, completionTokens: 1200, latencyMs: 1800 },
    { requestId: 'r3', sessionId: 'user-1', agent: 'writing', model: 'gpt-4o', promptTokens: 400, completionTokens: 600, latencyMs: 900 },
    { requestId: 'r4', sessionId: 'user-2', agent: 'research', model: 'gpt-4o', promptTokens: 700, completionTokens: 900, latencyMs: 1400 },
    { requestId: 'r5', sessionId: 'user-2', agent: 'code', model: 'gpt-4o', promptTokens: 800, completionTokens: 1500, latencyMs: 2100 },
    { requestId: 'r6', sessionId: 'user-2', agent: 'data', model: 'gpt-4o', promptTokens: 300, completionTokens: 400, latencyMs: 600 },
    { requestId: 'r7', sessionId: 'user-1', agent: 'code', model: 'gpt-4o', promptTokens: 900, completionTokens: 1800, latencyMs: 2500 },
  ];

  for (const u of usage) {
    costs.record(u);
  }

  // Reports
  console.log('--- By Agent ---');
  const byAgent = costs.byAgent();
  for (const [agent, data] of Object.entries(byAgent)) {
    console.log(`  ${agent}: ${data.calls} calls, ${data.totalTokens} tokens, $${data.totalCost.toFixed(4)}, avg ${data.avgLatency}ms`);
  }

  console.log('\n--- By Session ---');
  const bySession = costs.bySession();
  for (const [session, data] of Object.entries(bySession)) {
    console.log(`  ${session}: ${data.calls} calls, ${data.totalTokens} tokens, $${data.totalCost.toFixed(4)} [${data.agents.join(', ')}]`);
  }

  console.log('\n--- Summary ---');
  console.log(JSON.stringify(costs.summary(), null, 2));
}

demo().catch(console.error);
