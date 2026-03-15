/**
 * Chapter 11: End-to-End Testing with Recorded Interactions
 *
 * Records real API interactions, then replays them for deterministic testing.
 * Pattern: record once, test many times without API calls.
 *
 * Run: node test-e2e.js
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

/**
 * A recorded interaction fixture.
 * In practice, you'd save these to JSON files after a real API run.
 */
const RECORDED_INTERACTIONS = [
  {
    name: 'code-query-quicksort',
    input: { message: 'Write a quicksort function in JavaScript' },
    routing: { agent: 'code', confidence: 0.94 },
    agentResponse: {
      content: 'Here is a quicksort implementation:\n\nfunction quicksort(arr) {\n  if (arr.length <= 1) return arr;\n  const pivot = arr[0];\n  const left = arr.slice(1).filter(x => x <= pivot);\n  const right = arr.slice(1).filter(x => x > pivot);\n  return [...quicksort(left), pivot, ...quicksort(right)];\n}',
      toolCalls: [],
      usage: { prompt_tokens: 380, completion_tokens: 120, total_tokens: 500 },
    },
  },
  {
    name: 'research-query-patterns',
    input: { message: 'What is the observer pattern?' },
    routing: { agent: 'research', confidence: 0.91 },
    agentResponse: {
      content: 'The Observer pattern is a behavioral design pattern where an object (Subject) maintains a list of dependents (Observers) and notifies them of state changes.',
      toolCalls: [],
      usage: { prompt_tokens: 290, completion_tokens: 85, total_tokens: 375 },
    },
  },
  {
    name: 'ambiguous-query',
    input: { message: 'Help me with this' },
    routing: { agent: 'research', confidence: 0.35 },
    agentResponse: {
      content: 'Could you provide more details about what you need help with?',
      toolCalls: [],
      usage: { prompt_tokens: 200, completion_tokens: 25, total_tokens: 225 },
    },
  },
];

/**
 * Simulated orchestrator that uses recorded data.
 */
class RecordedOrchestrator {
  constructor(recordings) {
    this.recordings = new Map(recordings.map((r) => [r.name, r]));
  }

  async process(testName) {
    const recording = this.recordings.get(testName);
    if (!recording) throw new Error(`No recording found for: ${testName}`);

    return {
      routing: recording.routing,
      response: recording.agentResponse,
      input: recording.input,
    };
  }
}

// --- Tests ---

describe('End-to-End Tests (Recorded)', () => {
  const orchestrator = new RecordedOrchestrator(RECORDED_INTERACTIONS);

  it('should route code queries correctly and produce code output', async () => {
    const result = await orchestrator.process('code-query-quicksort');

    assert.equal(result.routing.agent, 'code');
    assert.ok(result.routing.confidence > 0.7);
    assert.ok(result.response.content.includes('quicksort'));
    assert.ok(result.response.content.includes('function'));
    assert.ok(result.response.usage.total_tokens > 0);
  });

  it('should route research queries and produce informational output', async () => {
    const result = await orchestrator.process('research-query-patterns');

    assert.equal(result.routing.agent, 'research');
    assert.ok(result.response.content.includes('Observer'));
    assert.ok(result.response.content.includes('pattern'));
  });

  it('should flag ambiguous queries with low confidence', async () => {
    const result = await orchestrator.process('ambiguous-query');

    assert.ok(result.routing.confidence < 0.5);
    assert.ok(result.response.content.includes('more details'));
  });

  it('should have reasonable token counts', async () => {
    for (const recording of RECORDED_INTERACTIONS) {
      const result = await orchestrator.process(recording.name);
      assert.ok(result.response.usage.total_tokens > 0, `${recording.name}: should have tokens`);
      assert.ok(result.response.usage.total_tokens < 10000, `${recording.name}: reasonable token count`);
      assert.equal(
        result.response.usage.total_tokens,
        result.response.usage.prompt_tokens + result.response.usage.completion_tokens,
        `${recording.name}: token math should add up`
      );
    }
  });
});

describe('Regression Tests', () => {
  const orchestrator = new RecordedOrchestrator(RECORDED_INTERACTIONS);

  it('code agent should not be routed for non-code queries', async () => {
    const result = await orchestrator.process('research-query-patterns');
    assert.notEqual(result.routing.agent, 'code');
  });

  it('response format should be consistent across agents', async () => {
    for (const recording of RECORDED_INTERACTIONS) {
      const result = await orchestrator.process(recording.name);

      // Every response should have these fields
      assert.ok('content' in result.response);
      assert.ok('toolCalls' in result.response);
      assert.ok('usage' in result.response);
      assert.ok(Array.isArray(result.response.toolCalls));
    }
  });
});
