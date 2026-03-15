/**
 * Chapter 8: Cost Controls
 *
 * LLM API calls cost money. These controls prevent runaway spending:
 * - Token budgets per request
 * - Spending caps per session/hour
 * - Request counting
 *
 * Run: node cost-controls.js
 */

export class CostTracker {
  constructor({
    maxTokensPerRequest = 10000,
    maxTokensPerSession = 50000,
    maxRequestsPerHour = 100,
    costPerInputToken = 0.0000025,   // GPT-4o pricing (approximate)
    costPerOutputToken = 0.00001,
  } = {}) {
    this.limits = { maxTokensPerRequest, maxTokensPerSession, maxRequestsPerHour };
    this.pricing = { costPerInputToken, costPerOutputToken };
    this.sessions = new Map();
    this.hourlyRequests = [];
  }

  /**
   * Check if a request is within budget before making it.
   */
  checkBudget(sessionId) {
    // Check hourly rate limit
    this._cleanHourlyRequests();
    if (this.hourlyRequests.length >= this.limits.maxRequestsPerHour) {
      throw new Error(`Rate limit: ${this.limits.maxRequestsPerHour} requests/hour exceeded`);
    }

    // Check session token budget
    const session = this._getSession(sessionId);
    if (session.totalTokens >= this.limits.maxTokensPerSession) {
      throw new Error(
        `Session token budget exhausted: ${session.totalTokens}/${this.limits.maxTokensPerSession}`
      );
    }

    return true;
  }

  /**
   * Record a completed request's usage.
   */
  recordUsage(sessionId, { promptTokens, completionTokens, agent }) {
    const totalTokens = promptTokens + completionTokens;
    const cost =
      promptTokens * this.pricing.costPerInputToken +
      completionTokens * this.pricing.costPerOutputToken;

    // Check per-request limit
    if (totalTokens > this.limits.maxTokensPerRequest) {
      console.warn(
        `Warning: request used ${totalTokens} tokens (limit: ${this.limits.maxTokensPerRequest})`
      );
    }

    // Update session totals
    const session = this._getSession(sessionId);
    session.totalTokens += totalTokens;
    session.totalCost += cost;
    session.requestCount++;
    session.byAgent[agent] = (session.byAgent[agent] || 0) + totalTokens;

    // Track hourly requests
    this.hourlyRequests.push(Date.now());

    return { totalTokens, cost };
  }

  /**
   * Get usage report for a session.
   */
  getReport(sessionId) {
    const session = this._getSession(sessionId);
    return {
      sessionId,
      totalTokens: session.totalTokens,
      totalCost: `$${session.totalCost.toFixed(4)}`,
      requestCount: session.requestCount,
      tokensByAgent: session.byAgent,
      budgetRemaining: this.limits.maxTokensPerSession - session.totalTokens,
      budgetUsedPercent: ((session.totalTokens / this.limits.maxTokensPerSession) * 100).toFixed(1) + '%',
    };
  }

  _getSession(sessionId) {
    if (!this.sessions.has(sessionId)) {
      this.sessions.set(sessionId, {
        totalTokens: 0,
        totalCost: 0,
        requestCount: 0,
        byAgent: {},
      });
    }
    return this.sessions.get(sessionId);
  }

  _cleanHourlyRequests() {
    const oneHourAgo = Date.now() - 3600000;
    this.hourlyRequests = this.hourlyRequests.filter((t) => t > oneHourAgo);
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('COST CONTROLS');
  console.log('Token budgets, spending caps, and usage tracking');
  console.log('='.repeat(60));
  console.log();

  const tracker = new CostTracker({
    maxTokensPerRequest: 5000,
    maxTokensPerSession: 15000,
    maxRequestsPerHour: 50,
  });

  const sessionId = 'user-123';

  // Simulate several requests
  const requests = [
    { agent: 'research', promptTokens: 500, completionTokens: 800 },
    { agent: 'code', promptTokens: 600, completionTokens: 1200 },
    { agent: 'writing', promptTokens: 400, completionTokens: 600 },
    { agent: 'data', promptTokens: 300, completionTokens: 400 },
    { agent: 'research', promptTokens: 700, completionTokens: 900 },
    { agent: 'code', promptTokens: 800, completionTokens: 1500 },
  ];

  for (const req of requests) {
    try {
      tracker.checkBudget(sessionId);
      const usage = tracker.recordUsage(sessionId, req);
      console.log(`  [${req.agent}] ${usage.totalTokens} tokens ($${usage.cost.toFixed(4)})`);
    } catch (err) {
      console.log(`  ✗ Blocked: ${err.message}`);
    }
  }

  console.log('\n--- Usage Report ---');
  const report = tracker.getReport(sessionId);
  console.log(JSON.stringify(report, null, 2));

  // Try to exceed budget
  console.log('\n--- Exceeding Budget ---');
  try {
    tracker.recordUsage(sessionId, { agent: 'research', promptTokens: 5000, completionTokens: 5000 });
    tracker.checkBudget(sessionId);
  } catch (err) {
    console.log(`  ✗ ${err.message}`);
  }
}

demo().catch(console.error);
