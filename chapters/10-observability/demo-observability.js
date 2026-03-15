/**
 * Chapter 10: Full Observability Demo
 *
 * Combines tracing, logging, cost attribution, and latency tracking
 * into a single observable orchestrator pipeline.
 *
 * Run: node demo-observability.js
 */

import { Trace, Tracer } from './request-tracing.js';
import { Logger } from './structured-logging.js';
import { CostAttributor } from './cost-attribution.js';
import { LatencyTracker } from './latency-tracking.js';

async function demo() {
  console.log('='.repeat(60));
  console.log('OBSERVABLE ORCHESTRATOR');
  console.log('Tracing + Logging + Costs + Latency — all together');
  console.log('='.repeat(60));
  console.log();

  // Set up infrastructure
  const tracer = new Tracer();
  const logger = new Logger({ level: 'info', output: 'buffer' });
  const costs = new CostAttributor();
  const latency = new LatencyTracker();

  // Simulate processing two requests
  const requests = [
    { id: 'req-1', session: 'user-1', message: 'Explain quicksort', expectedAgent: 'research' },
    { id: 'req-2', session: 'user-1', message: 'Write a merge sort function', expectedAgent: 'code' },
  ];

  for (const req of requests) {
    const trace = tracer.startTrace(req.id);
    const log = logger.child({ requestId: req.id, sessionId: req.session });

    log.info('Request received', { message: req.message });

    // Route
    const routeSpan = trace.startSpan('route');
    const routeResult = await latency.time('route', async () => {
      await new Promise((r) => setTimeout(r, 50 + Math.random() * 100));
      return { agent: req.expectedAgent, confidence: 0.85 + Math.random() * 0.1 };
    });
    trace.addEvent(routeSpan, 'classified', routeResult);
    trace.endSpan(routeSpan);
    log.info('Routed', routeResult);

    // Agent processing
    const agentSpan = trace.startSpan(`agent.${routeResult.agent}`);
    const agentResult = await latency.time(`agent.${routeResult.agent}`, async () => {
      await new Promise((r) => setTimeout(r, 200 + Math.random() * 300));
      return {
        content: `Response from ${routeResult.agent} agent`,
        promptTokens: 300 + Math.floor(Math.random() * 400),
        completionTokens: 200 + Math.floor(Math.random() * 500),
      };
    });
    trace.addEvent(agentSpan, 'llm_complete', {
      tokens: agentResult.promptTokens + agentResult.completionTokens,
    });
    trace.endSpan(agentSpan);

    // Record costs
    costs.record({
      requestId: req.id,
      sessionId: req.session,
      agent: routeResult.agent,
      model: 'gpt-4o',
      promptTokens: agentResult.promptTokens,
      completionTokens: agentResult.completionTokens,
      latencyMs: trace.spans[trace.spans.length - 1].duration,
    });

    log.info('Completed', { agent: routeResult.agent, tokens: agentResult.promptTokens + agentResult.completionTokens });

    trace.printTimeline();
  }

  // --- Reports ---
  console.log('\n' + '='.repeat(60));
  console.log('REPORTS');
  console.log('='.repeat(60));

  console.log('\n--- Log Stream ---');
  for (const entry of logger.getBuffer()) {
    const icon = { info: '→', warn: '⚠', error: '✗' }[entry.level] || '·';
    console.log(`  ${icon} [${entry.requestId}] ${entry.message}`);
  }

  console.log('\n--- Cost Attribution ---');
  const byAgent = costs.byAgent();
  for (const [agent, data] of Object.entries(byAgent)) {
    console.log(`  ${agent}: ${data.calls} calls, $${data.totalCost.toFixed(4)}`);
  }
  console.log(`  Total: ${costs.summary().totalCost}`);

  console.log('\n--- Latency Waterfall ---');
  latency.printWaterfall();

  console.log('\n--- Traces ---');
  for (const t of tracer.listTraces()) {
    console.log(`  ${t.traceId}: ${t.spanCount} spans, ${t.totalDuration}ms`);
  }
}

demo().catch(console.error);
