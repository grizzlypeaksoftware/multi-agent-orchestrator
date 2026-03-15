/**
 * Chapter 11: Integration Testing the Router
 *
 * Tests routing logic with mocked LLM responses.
 * Verifies correct agent selection, confidence scoring, and fallback chains.
 *
 * Run: node test-router.js
 */

import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';

/**
 * A testable router that accepts an injected LLM client.
 */
class TestableRouter {
  constructor({ agents, llmClient, confidenceThreshold = 0.7 }) {
    this.agents = agents;
    this.llmClient = llmClient;
    this.confidenceThreshold = confidenceThreshold;
  }

  async route(message) {
    const agentList = this.agents
      .map((a) => `- ${a.name}: ${a.description}`)
      .join('\n');

    const response = await this.llmClient.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are a router. Choose the best agent.\nAvailable:\n${agentList}\nRespond with JSON: { "agent": "<name>", "confidence": <0.0-1.0> }`,
        },
        { role: 'user', content: message },
      ],
      response_format: { type: 'json_object' },
    });

    try {
      const parsed = JSON.parse(response.choices[0].message.content);
      return {
        agent: parsed.agent,
        confidence: parsed.confidence,
        belowThreshold: parsed.confidence < this.confidenceThreshold,
      };
    } catch {
      return { agent: null, confidence: 0, belowThreshold: true };
    }
  }
}

function mockRouterResponse(agent, confidence) {
  return {
    choices: [{
      message: {
        role: 'assistant',
        content: JSON.stringify({ agent, confidence }),
      },
      finish_reason: 'stop',
    }],
    usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 },
  };
}

const agents = [
  { name: 'research', description: 'Answers factual questions' },
  { name: 'code', description: 'Writes and debugs code' },
  { name: 'writing', description: 'Helps with prose and content' },
  { name: 'data', description: 'Analyzes data and creates charts' },
];

// --- Tests ---

describe('Router Integration Tests', () => {
  it('should route code queries to the code agent', async () => {
    const client = {
      chat: { completions: { create: mock.fn(async () => mockRouterResponse('code', 0.95)) } },
    };

    const router = new TestableRouter({ agents, llmClient: client });
    const result = await router.route('Write a binary search function');

    assert.equal(result.agent, 'code');
    assert.ok(result.confidence >= 0.9);
    assert.equal(result.belowThreshold, false);
  });

  it('should route research queries to the research agent', async () => {
    const client = {
      chat: { completions: { create: mock.fn(async () => mockRouterResponse('research', 0.88)) } },
    };

    const router = new TestableRouter({ agents, llmClient: client });
    const result = await router.route('What is the observer pattern?');

    assert.equal(result.agent, 'research');
    assert.ok(result.confidence > 0.7);
  });

  it('should flag low-confidence routing', async () => {
    const client = {
      chat: { completions: { create: mock.fn(async () => mockRouterResponse('research', 0.45)) } },
    };

    const router = new TestableRouter({ agents, llmClient: client });
    const result = await router.route('Something ambiguous');

    assert.equal(result.belowThreshold, true);
    assert.ok(result.confidence < 0.7);
  });

  it('should handle malformed LLM response', async () => {
    const client = {
      chat: { completions: { create: mock.fn(async () => ({
        choices: [{ message: { role: 'assistant', content: 'not json' }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 100, completion_tokens: 10, total_tokens: 110 },
      })) } },
    };

    const router = new TestableRouter({ agents, llmClient: client });
    const result = await router.route('Hello');

    assert.equal(result.agent, null);
    assert.equal(result.confidence, 0);
    assert.equal(result.belowThreshold, true);
  });

  it('should include all agents in the system prompt', async () => {
    const createFn = mock.fn(async () => mockRouterResponse('code', 0.9));
    const client = { chat: { completions: { create: createFn } } };

    const router = new TestableRouter({ agents, llmClient: client });
    await router.route('Test');

    const call = createFn.mock.calls[0];
    const systemMsg = call.arguments[0].messages[0].content;
    for (const agent of agents) {
      assert.ok(systemMsg.includes(agent.name), `System prompt should include ${agent.name}`);
    }
  });

  it('should respect custom confidence threshold', async () => {
    const client = {
      chat: { completions: { create: mock.fn(async () => mockRouterResponse('code', 0.85)) } },
    };

    // Strict threshold
    const strictRouter = new TestableRouter({ agents, llmClient: client, confidenceThreshold: 0.9 });
    const result = await strictRouter.route('Write code');

    assert.equal(result.belowThreshold, true); // 0.85 < 0.9
  });
});
