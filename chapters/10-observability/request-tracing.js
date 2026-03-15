/**
 * Chapter 10: Request Tracing
 *
 * Trace a request through the entire orchestrator pipeline.
 * Each span tracks timing, inputs, outputs, and metadata.
 * No external dependencies — just structured data.
 *
 * Run: node request-tracing.js
 */

import { randomUUID } from 'crypto';

/**
 * A trace represents the full lifecycle of a single user request.
 * Contains nested spans for each processing stage.
 */
export class Trace {
  constructor(requestId) {
    this.traceId = requestId || randomUUID();
    this.spans = [];
    this.startTime = Date.now();
    this.metadata = {};
  }

  /**
   * Start a new span within this trace.
   */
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

  /**
   * End a span and record its duration.
   */
  endSpan(span, { status = 'ok', error } = {}) {
    span.endTime = Date.now();
    span.duration = span.endTime - span.startTime;
    span.status = error ? 'error' : status;
    if (error) span.error = error;
  }

  /**
   * Add an event to a span (e.g., "tool_called", "token_generated").
   */
  addEvent(span, name, data = {}) {
    span.events.push({
      name,
      timestamp: Date.now(),
      ...data,
    });
  }

  /**
   * Get the full trace as a structured object.
   */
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

  /**
   * Pretty-print the trace as a timeline.
   */
  printTimeline() {
    console.log(`\nTrace: ${this.traceId}`);
    console.log(`Total: ${Date.now() - this.startTime}ms`);
    console.log('─'.repeat(60));

    for (const span of this.spans) {
      const offset = span.startTime - this.startTime;
      const dur = span.duration || (Date.now() - span.startTime);
      const status = span.status === 'error' ? '✗' : '✓';
      const indent = '  ';

      console.log(
        `${indent}${status} ${span.name} ` +
        `[+${offset}ms, ${dur}ms] ` +
        `${span.events.length ? `(${span.events.length} events)` : ''}`
      );

      if (span.error) {
        console.log(`${indent}  Error: ${span.error}`);
      }
    }
    console.log('─'.repeat(60));
  }
}

/**
 * Tracer: manages traces across requests.
 */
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

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('REQUEST TRACING');
  console.log('Track a request through every orchestrator stage');
  console.log('='.repeat(60));

  const tracer = new Tracer();
  const trace = tracer.startTrace();

  // Simulate: routing → agent processing → tool calls → response
  const routeSpan = trace.startSpan('route', { input: 'Write a sorting function' });
  await new Promise((r) => setTimeout(r, 30));
  trace.addEvent(routeSpan, 'classification', { agent: 'code', confidence: 0.92 });
  trace.endSpan(routeSpan);

  const agentSpan = trace.startSpan('agent.code', { model: 'gpt-4o' });
  await new Promise((r) => setTimeout(r, 80));
  trace.addEvent(agentSpan, 'llm_call', { promptTokens: 450, completionTokens: 280 });

  // Nested tool call
  const toolSpan = trace.startSpan('tool.run_code', { code: 'function sort(arr) { ... }' });
  await new Promise((r) => setTimeout(r, 20));
  trace.addEvent(toolSpan, 'execution_complete', { exitCode: 0 });
  trace.endSpan(toolSpan);

  trace.addEvent(agentSpan, 'llm_call_2', { promptTokens: 600, completionTokens: 150 });
  await new Promise((r) => setTimeout(r, 50));
  trace.endSpan(agentSpan);

  const responseSpan = trace.startSpan('response', { format: 'text' });
  await new Promise((r) => setTimeout(r, 10));
  trace.endSpan(responseSpan);

  // Print results
  trace.printTimeline();

  console.log('\n--- Full Trace JSON ---');
  const json = trace.toJSON();
  console.log(JSON.stringify(json, null, 2));

  console.log('\n--- All Traces ---');
  console.log(tracer.listTraces());
}

demo().catch(console.error);
