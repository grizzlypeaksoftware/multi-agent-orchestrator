/**
 * Production metrics — counters, histograms, gauges.
 */

export class Metrics {
  constructor() {
    this.counters = {};
    this.histograms = {};
    this.gauges = {};
  }

  increment(name, labels = {}, value = 1) {
    const key = this._key(name, labels);
    this.counters[key] = (this.counters[key] || 0) + value;
  }

  observe(name, value, labels = {}) {
    const key = this._key(name, labels);
    if (!this.histograms[key]) this.histograms[key] = [];
    this.histograms[key].push(value);
  }

  set(name, value, labels = {}) {
    const key = this._key(name, labels);
    this.gauges[key] = value;
  }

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

  export() {
    return {
      counters: { ...this.counters },
      gauges: { ...this.gauges },
      histograms: Object.fromEntries(
        Object.entries(this.histograms).map(([k, v]) => {
          const sorted = [...v].sort((a, b) => a - b);
          return [k, { count: sorted.length, avg: Math.round(sorted.reduce((a, b) => a + b, 0) / sorted.length) }];
        })
      ),
    };
  }

  _key(name, labels) {
    const labelStr = Object.entries(labels).map(([k, v]) => `${k}="${v}"`).join(',');
    return labelStr ? `${name}{${labelStr}}` : name;
  }
}
