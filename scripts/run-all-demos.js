#!/usr/bin/env node

/**
 * Run every chapter demo and report pass/fail.
 *
 * Usage:
 *   node scripts/run-all-demos.js          # no-API demos only (default)
 *   node scripts/run-all-demos.js --all    # include demos that need OPENAI_API_KEY
 */

import { execFile } from 'child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const includeApi = process.argv.includes('--all');

// Each entry: [chapter dir, file, needsApiKey]
const demos = [
  // Chapter 1 — need API key
  ['chapters/01-why-multi-agent', 'single-agent-ceiling.js', true],
  ['chapters/01-why-multi-agent', 'multi-agent-preview.js', true],

  // Chapter 2 — need API key
  ['chapters/02-the-agent-loop', 'minimal-agent.js', true],
  ['chapters/02-the-agent-loop', 'agent-loop.js', true],
  ['chapters/02-the-agent-loop', 'tool-use-basics.js', true],
  ['chapters/02-the-agent-loop', 'streaming-basics.js', true],

  // Chapter 3 — need API key
  ['chapters/03-tool-design', 'tool-schema-examples.js', true],
  ['chapters/03-tool-design', 'tool-registry.js', true],
  ['chapters/03-tool-design', 'tool-categories.js', true],
  ['chapters/03-tool-design', 'agent-with-tools.js', true],

  // Chapter 4 — need API key
  ['chapters/04-router-agent', 'basic-router.js', true],
  ['chapters/04-router-agent', 'confidence-scoring.js', true],
  ['chapters/04-router-agent', 'fallback-chain.js', true],
  ['chapters/04-router-agent', 'multi-step-routing.js', true],

  // Chapter 5 — need API key
  ['chapters/05-specialized-agents', 'demo.js', true],

  // Chapter 6 — need API key
  ['chapters/06-orchestration-layer', 'sequential-execution.js', true],
  ['chapters/06-orchestration-layer', 'parallel-execution.js', true],
  ['chapters/06-orchestration-layer', 'orchestrator.js', true],

  // Chapter 7 — no API needed (except summarizer)
  ['chapters/07-shared-memory', 'in-memory-store.js', false],
  ['chapters/07-shared-memory', 'context-window.js', false],
  ['chapters/07-shared-memory', 'user-profiles.js', false],
  ['chapters/07-shared-memory', 'task-state.js', false],
  ['chapters/07-shared-memory', 'demo-with-memory.js', false],

  // Chapter 8 — no API needed
  ['chapters/08-error-handling', 'retry-strategies.js', false],
  ['chapters/08-error-handling', 'circuit-breaker.js', false],
  ['chapters/08-error-handling', 'graceful-degradation.js', false],
  ['chapters/08-error-handling', 'cost-controls.js', false],
  ['chapters/08-error-handling', 'rate-limiter.js', false],
  ['chapters/08-error-handling', 'demo-resilient.js', false],

  // Chapter 9 — no API needed (except sse-server, stream-router)
  ['chapters/09-streaming', 'progress-indicators.js', false],
  ['chapters/09-streaming', 'cancellation.js', false],
  ['chapters/09-streaming', 'websocket-alt.js', false],
  ['chapters/09-streaming', 'demo-streaming.js', false],

  // Chapter 10 — no API needed
  ['chapters/10-observability', 'request-tracing.js', false],
  ['chapters/10-observability', 'structured-logging.js', false],
  ['chapters/10-observability', 'cost-attribution.js', false],
  ['chapters/10-observability', 'latency-tracking.js', false],
  ['chapters/10-observability', 'request-replay.js', false],
  ['chapters/10-observability', 'demo-observability.js', false],

  // Chapter 11 — no API needed
  ['chapters/11-testing', 'test-agents.js', false],
  ['chapters/11-testing', 'test-router.js', false],
  ['chapters/11-testing', 'test-e2e.js', false],
  ['chapters/11-testing', 'evaluation.js', false],
  ['chapters/11-testing', 'load-test.js', false],

  // Chapter 12 — no API needed (except server.js which starts Express)
  ['chapters/12-deployment', 'env-config.js', false],
  ['chapters/12-deployment', 'health-checks.js', false],
  ['chapters/12-deployment', 'scaling-strategies.js', false],
  ['chapters/12-deployment', 'monitoring.js', false],
  ['chapters/12-deployment', 'demo-deployment.js', false],

  // Chapter 13 — no API needed
  ['chapters/13-advanced-routing', 'semantic-routing.js', false],
  ['chapters/13-advanced-routing', 'learned-routing.js', false],
  ['chapters/13-advanced-routing', 'hierarchical-routing.js', false],
  ['chapters/13-advanced-routing', 'dynamic-registration.js', false],
  ['chapters/13-advanced-routing', 'ab-testing.js', false],
  ['chapters/13-advanced-routing', 'demo-advanced-routing.js', false],

  // Chapter 14 — no API needed
  ['chapters/14-collaboration', 'chain-of-thought.js', false],
  ['chapters/14-collaboration', 'critic-pattern.js', false],
  ['chapters/14-collaboration', 'consensus.js', false],
  ['chapters/14-collaboration', 'human-in-the-loop.js', false],
  ['chapters/14-collaboration', 'fan-out-fan-in.js', false],
  ['chapters/14-collaboration', 'demo-collaboration.js', false],

  // Chapter 15 — no API needed
  ['chapters/15-building-your-own', 'custom-agents.js', false],
  ['chapters/15-building-your-own', 'api-integration.js', false],
  ['chapters/15-building-your-own', 'auth-multi-tenant.js', false],
  ['chapters/15-building-your-own', 'caching.js', false],
  ['chapters/15-building-your-own', 'demo-full-system.js', false],
];

function run(cwd, file, timeoutMs = 30000) {
  return new Promise((resolve) => {
    const child = execFile('node', [file], { cwd, timeout: timeoutMs }, (err, stdout, stderr) => {
      if (err) {
        // Timeout or crash
        resolve({ ok: false, error: err.message, stdout, stderr });
      } else {
        resolve({ ok: true, stdout, stderr });
      }
    });
  });
}

async function main() {
  const filtered = demos.filter(([, , needsApi]) => includeApi || !needsApi);

  console.log(`Running ${filtered.length} demos${includeApi ? ' (including API demos)' : ' (no-API only)'}...\n`);

  const results = [];
  let passed = 0;
  let failed = 0;

  for (const [dir, file, needsApi] of filtered) {
    const cwd = resolve(root, dir);
    const label = `${dir}/${file}`;
    process.stdout.write(`  ${label} ... `);

    const result = await run(cwd, file);
    if (result.ok) {
      passed++;
      console.log('PASS');
    } else {
      failed++;
      console.log('FAIL');
      console.log(`    ${result.error}`);
      if (result.stderr) console.log(`    ${result.stderr.trim().split('\n')[0]}`);
    }
    results.push({ label, ...result });
  }

  console.log(`\n${'='.repeat(50)}`);
  console.log(`Results: ${passed} passed, ${failed} failed, ${filtered.length} total`);

  if (failed > 0) {
    console.log('\nFailed:');
    for (const r of results.filter((r) => !r.ok)) {
      console.log(`  - ${r.label}`);
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
