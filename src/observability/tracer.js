/**
 * Production tracer — request-level tracing with spans.
 */

import { randomUUID } from 'crypto';

export class Trace {
  constructor(requestId) {
    this.traceId = requestId || randomUUID();
    this.spans = [];
    this.startTime = Date.now();
    this.metadata = {};
  }

  startSpan(name, attributes = {}) {
    const span = {
      spanId: randomUUID().slice(0, 8),
      traceId: this.traceId,
      name,
      startTime: Date.now(),
      endTime: null,
      duration: null,
      attributes,
      events: [],
      status: 'in_progress',
    };
    this.spans.push(span);
    return span;
  }

  endSpan(span, { status = 'ok', error } = {}) {
    span.endTime = Date.now();
    span.duration = span.endTime - span.startTime;
    span.status = error ? 'error' : status;
    if (error) span.error = error;
  }

  addEvent(span, name, data = {}) {
    span.events.push({ name, timestamp: Date.now(), ...data });
  }

  toJSON() {
    return {
      traceId: this.traceId,
      startTime: this.startTime,
      totalDuration: Date.now() - this.startTime,
      spanCount: this.spans.length,
      metadata: this.metadata,
      spans: this.spans,
    };
  }
}

export class Tracer {
  constructor() {
    this.traces = new Map();
  }

  startTrace(requestId) {
    const trace = new Trace(requestId);
    this.traces.set(trace.traceId, trace);
    return trace;
  }

  getTrace(traceId) {
    return this.traces.get(traceId);
  }

  listTraces() {
    return Array.from(this.traces.values()).map((t) => ({
      traceId: t.traceId,
      spanCount: t.spans.length,
      totalDuration: Date.now() - t.startTime,
    }));
  }
}
