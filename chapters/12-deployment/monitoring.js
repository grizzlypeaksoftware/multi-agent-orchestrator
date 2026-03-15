/**
 * Chapter 12: Production Monitoring
 *
 * Metrics collection, SLO tracking, and alerting.
 * Uses simple in-process counters (in prod, ship to Prometheus/Datadog).
 *
 * Run: node monitoring.js
 */

/**
 * Metrics collector for the orchestrator.
 */
export class Metrics {
  constructor() {
    this.counters = {};
    this.histograms = {};
    this.gauges = {};
  }

  /**
   * Increment a counter (e.g., total requests).
   */
  increment(name, labels = {}, value = 1) {
    const key = this._key(name, labels);
    this.counters[key] = (this.counters[key] || 0) + value;
  }

  /**
   * Record a value in a histogram (e.g., latency).
   */
  observe(name, value, labels = {}) {
    const key = this._key(name, labels);
    if (!this.histograms[key]) this.histograms[key] = [];
    this.histograms[key].push(value);
  }

  /**
   * Set a gauge value (e.g., active connections).
   */
  set(name, value, labels = {}) {
    const key = this._key(name, labels);
    this.gauges[key] = value;
  }

  /**
   * Get histogram stats.
   */
  getHistogramStats(name, labels = {}) {
    const key = this._key(name, labels);
    const values = this.histograms[key] || [];
    if (values.length === 0) return null;

    const sorted = [...values].sort((a, b) => a - b);
    return {
      count: sorted.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      avg: Math.round(sorted.reduce((a, b) => a + b, 0) / sorted.length),
      p50: sorted[Math.floor(sorted.length * 0.5)],
      p95: sorted[Math.floor(sorted.length * 0.95)],
      p99: sorted[Math.floor(sorted.length * 0.99)],
    };
  }

  /**
   * Export all metrics (for shipping to a monitoring backend).
   */
  export() {
    return {
      counters: { ...this.counters },
      gauges: { ...this.gauges },
      histograms: Object.fromEntries(
        Object.entries(this.histograms).map(([k, v]) => [k, this.getHistogramStats(k.split('{')[0])])
      ),
    };
  }

  _key(name, labels) {
    const labelStr = Object.entries(labels).map(([k, v]) => `${k}="${v}"`).join(',');
    return labelStr ? `${name}{${labelStr}}` : name;
  }
}

/**
 * SLO tracker: monitors service level objectives.
 */
export class SLOTracker {
  constructor(slos) {
    this.slos = slos; // [{ name, target, metric, threshold }]
    this.measurements = {};
  }

  record(sloName, value) {
    if (!this.measurements[sloName]) this.measurements[sloName] = [];
    this.measurements[sloName].push(value);
  }

  check() {
    return this.slos.map((slo) => {
      const values = this.measurements[slo.name] || [];
      if (values.length === 0) return { ...slo, status: 'no_data' };

      let passing;
      if (slo.metric === 'latency_p95') {
        const sorted = [...values].sort((a, b) => a - b);
        const p95 = sorted[Math.floor(sorted.length * 0.95)];
        passing = p95 <= slo.threshold;
        return { ...slo, current: p95, passing, status: passing ? 'ok' : 'violated' };
      }

      if (slo.metric === 'error_rate') {
        const errorRate = values.filter((v) => v === 'error').length / values.length;
        passing = errorRate <= slo.threshold;
        return { ...slo, current: Math.round(errorRate * 10000) / 100, passing, status: passing ? 'ok' : 'violated' };
      }

      if (slo.metric === 'availability') {
        const upCount = values.filter((v) => v === 'up').length;
        const availability = upCount / values.length;
        passing = availability >= slo.target;
        return { ...slo, current: Math.round(availability * 10000) / 100, passing, status: passing ? 'ok' : 'violated' };
      }

      return { ...slo, status: 'unknown_metric' };
    });
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('PRODUCTION MONITORING');
  console.log('Metrics, SLOs, and alerting');
  console.log('='.repeat(60));
  console.log();

  // --- Metrics ---
  console.log('--- Metrics Collection ---');
  const metrics = new Metrics();

  // Simulate orchestrator activity
  for (let i = 0; i < 50; i++) {
    const agent = ['research', 'code', 'writing', 'data'][Math.floor(Math.random() * 4)];
    const latency = 100 + Math.random() * 900;
    const isError = Math.random() < 0.05;

    metrics.increment('requests_total', { agent });
    metrics.observe('request_latency_ms', Math.round(latency), { agent });

    if (isError) {
      metrics.increment('errors_total', { agent });
    }
  }

  metrics.set('active_sessions', 12);
  metrics.set('circuit_breaker_state', 0); // 0=closed, 1=open

  const exported = metrics.export();
  console.log('Counters:', JSON.stringify(exported.counters, null, 2));
  console.log('Gauges:', JSON.stringify(exported.gauges, null, 2));

  const latencyStats = metrics.getHistogramStats('request_latency_ms');
  console.log('Latency:', JSON.stringify(latencyStats, null, 2));

  // --- SLOs ---
  console.log('\n--- SLO Tracking ---');
  const sloTracker = new SLOTracker([
    { name: 'api_latency', target: 0.95, metric: 'latency_p95', threshold: 500 },
    { name: 'error_budget', target: 0.99, metric: 'error_rate', threshold: 0.01 },
    { name: 'uptime', target: 0.999, metric: 'availability', threshold: 0.999 },
  ]);

  // Record latency measurements
  for (let i = 0; i < 100; i++) {
    const latency = Math.random() < 0.95 ? 100 + Math.random() * 300 : 500 + Math.random() * 500;
    sloTracker.record('api_latency', latency);
  }

  // Record errors
  for (let i = 0; i < 100; i++) {
    sloTracker.record('error_budget', Math.random() < 0.02 ? 'error' : 'ok');
  }

  // Record availability
  for (let i = 0; i < 1000; i++) {
    sloTracker.record('uptime', Math.random() < 0.999 ? 'up' : 'down');
  }

  const sloResults = sloTracker.check();
  for (const slo of sloResults) {
    const icon = slo.status === 'ok' ? '✓' : '✗';
    console.log(`  ${icon} ${slo.name}: ${slo.current} (threshold: ${slo.threshold}, target: ${slo.target}) → ${slo.status}`);
  }
}

demo().catch(console.error);
