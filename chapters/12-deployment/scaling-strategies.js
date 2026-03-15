/**
 * Chapter 12: Scaling Strategies
 *
 * Patterns for scaling multi-agent systems:
 * - Agent pool with concurrency limits
 * - Request queuing
 * - Horizontal scaling concepts
 *
 * Run: node scaling-strategies.js
 */

/**
 * Agent Pool: limits concurrent agent executions.
 */
export class AgentPool {
  constructor({ maxConcurrent = 5 } = {}) {
    this.maxConcurrent = maxConcurrent;
    this.running = 0;
    this.queue = [];
    this.stats = { processed: 0, queued: 0, maxQueueDepth: 0 };
  }

  /**
   * Submit work to the pool. Queues if at capacity.
   */
  async submit(fn) {
    if (this.running < this.maxConcurrent) {
      return this._execute(fn);
    }

    // Queue the request
    this.stats.queued++;
    this.stats.maxQueueDepth = Math.max(this.stats.maxQueueDepth, this.queue.length + 1);

    return new Promise((resolve, reject) => {
      this.queue.push({ fn, resolve, reject });
    });
  }

  async _execute(fn) {
    this.running++;
    try {
      const result = await fn();
      this.stats.processed++;
      return result;
    } finally {
      this.running--;
      this._processQueue();
    }
  }

  _processQueue() {
    if (this.queue.length > 0 && this.running < this.maxConcurrent) {
      const { fn, resolve, reject } = this.queue.shift();
      this._execute(fn).then(resolve, reject);
    }
  }

  getStatus() {
    return {
      running: this.running,
      queued: this.queue.length,
      capacity: this.maxConcurrent,
      utilization: `${Math.round((this.running / this.maxConcurrent) * 100)}%`,
      stats: this.stats,
    };
  }
}

/**
 * Request Queue: prioritized queue for incoming requests.
 */
export class RequestQueue {
  constructor() {
    this.queues = { high: [], normal: [], low: [] };
    this.stats = { enqueued: 0, dequeued: 0 };
  }

  enqueue(request, priority = 'normal') {
    this.queues[priority].push({ ...request, enqueuedAt: Date.now() });
    this.stats.enqueued++;
  }

  dequeue() {
    // High priority first
    for (const priority of ['high', 'normal', 'low']) {
      if (this.queues[priority].length > 0) {
        this.stats.dequeued++;
        const item = this.queues[priority].shift();
        item.waitTime = Date.now() - item.enqueuedAt;
        return { ...item, priority };
      }
    }
    return null;
  }

  size() {
    return Object.values(this.queues).reduce((sum, q) => sum + q.length, 0);
  }

  getStatus() {
    return {
      total: this.size(),
      high: this.queues.high.length,
      normal: this.queues.normal.length,
      low: this.queues.low.length,
      stats: this.stats,
    };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('SCALING STRATEGIES');
  console.log('Agent pools, request queues, and concurrency control');
  console.log('='.repeat(60));
  console.log();

  // --- Agent Pool ---
  console.log('--- Agent Pool (max 3 concurrent) ---');
  const pool = new AgentPool({ maxConcurrent: 3 });

  // Submit 8 tasks
  const tasks = Array.from({ length: 8 }, (_, i) =>
    pool.submit(async () => {
      const duration = 100 + Math.random() * 200;
      await new Promise((r) => setTimeout(r, duration));
      return { task: i + 1, duration: Math.round(duration) };
    })
  );

  // Monitor pool while tasks run
  const monitor = setInterval(() => {
    const status = pool.getStatus();
    console.log(`  Running: ${status.running}/${status.capacity} | Queued: ${status.queued}`);
  }, 150);

  const results = await Promise.all(tasks);
  clearInterval(monitor);

  console.log(`  Completed: ${results.length} tasks`);
  console.log(`  Pool stats: ${JSON.stringify(pool.getStatus().stats)}`);
  console.log();

  // --- Request Queue ---
  console.log('--- Priority Request Queue ---');
  const queue = new RequestQueue();

  // Simulate incoming requests with different priorities
  queue.enqueue({ message: 'Background cleanup', id: 1 }, 'low');
  queue.enqueue({ message: 'User chat request', id: 2 }, 'normal');
  queue.enqueue({ message: 'Another user request', id: 3 }, 'normal');
  queue.enqueue({ message: 'Admin escalation', id: 4 }, 'high');
  queue.enqueue({ message: 'Batch job', id: 5 }, 'low');

  console.log(`  Queue status: ${JSON.stringify(queue.getStatus())}`);
  console.log();

  // Process in priority order
  console.log('  Processing order:');
  let item;
  while ((item = queue.dequeue())) {
    console.log(`    [${item.priority}] ${item.message} (waited ${item.waitTime}ms)`);
  }

  // --- Horizontal Scaling Concepts ---
  console.log('\n--- Horizontal Scaling Notes ---');
  const scalingNotes = [
    'Stateless orchestrator: store sessions in Redis/SQLite, not memory',
    'Load balancer: round-robin or least-connections across instances',
    'Sticky sessions: use session ID to route to same instance (optional)',
    'Agent pool per instance: each instance has its own concurrency limit',
    'Shared rate limiter: use Redis for distributed rate limiting',
    'Health checks: each instance exposes /healthz and /readyz',
  ];

  for (const note of scalingNotes) {
    console.log(`  • ${note}`);
  }
}

demo().catch(console.error);
