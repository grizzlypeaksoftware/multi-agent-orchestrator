/**
 * Chapter 11: Unit Testing Agents
 *
 * Test individual agents with mocked LLM responses.
 * No API calls needed — we intercept at the client level.
 *
 * Run: node test-agents.js
 */

import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';

/**
 * A minimal agent class for testing purposes.
 * In your real codebase, import from src/agents/base-agent.js
 */
class TestableAgent {
  constructor({ name, systemPrompt, tools = [], llmClient }) {
    this.name = name;
    this.systemPrompt = systemPrompt;
    this.tools = tools;
    this.llmClient = llmClient; // Inject for testability
  }

  async process(messages) {
    const response = await this.llmClient.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: this.systemPrompt },
        ...messages,
      ],
      tools: this.tools.length ? this.tools : undefined,
    });

    const choice = response.choices[0];

    // Handle tool calls
    if (choice.message.tool_calls?.length) {
      return {
        content: choice.message.content,
        toolCalls: choice.message.tool_calls,
        usage: response.usage,
      };
    }

    return {
      content: choice.message.content,
      toolCalls: [],
      usage: response.usage,
    };
  }
}

/**
 * Create a mock LLM client that returns predetermined responses.
 */
function createMockClient(responses) {
  let callIndex = 0;

  return {
    chat: {
      completions: {
        create: mock.fn(async (params) => {
          const response = responses[callIndex] || responses[responses.length - 1];
          callIndex++;
          return response;
        }),
      },
    },
  };
}

/**
 * Helper: create a standard LLM response object.
 */
function mockResponse(content, { toolCalls, usage } = {}) {
  return {
    choices: [{
      message: {
        role: 'assistant',
        content,
        tool_calls: toolCalls || undefined,
      },
      finish_reason: toolCalls ? 'tool_calls' : 'stop',
    }],
    usage: usage || { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
  };
}

// --- Tests ---

describe('Agent Unit Tests', () => {
  it('should return a text response', async () => {
    const client = createMockClient([
      mockResponse('The quicksort algorithm has O(n log n) average complexity.'),
    ]);

    const agent = new TestableAgent({
      name: 'research',
      systemPrompt: 'You are a research specialist.',
      llmClient: client,
    });

    const result = await agent.process([
      { role: 'user', content: 'Explain quicksort' },
    ]);

    assert.ok(result.content.includes('quicksort'));
    assert.equal(result.toolCalls.length, 0);
    assert.equal(client.chat.completions.create.mock.callCount(), 1);
  });

  it('should handle tool calls', async () => {
    const client = createMockClient([
      mockResponse(null, {
        toolCalls: [{
          id: 'call_1',
          type: 'function',
          function: {
            name: 'run_code',
            arguments: JSON.stringify({ code: 'console.log(42)' }),
          },
        }],
      }),
    ]);

    const agent = new TestableAgent({
      name: 'code',
      systemPrompt: 'You are a code specialist.',
      tools: [{
        type: 'function',
        function: {
          name: 'run_code',
          description: 'Execute JavaScript code',
          parameters: { type: 'object', properties: { code: { type: 'string' } } },
        },
      }],
      llmClient: client,
    });

    const result = await agent.process([
      { role: 'user', content: 'Run console.log(42)' },
    ]);

    assert.equal(result.toolCalls.length, 1);
    assert.equal(result.toolCalls[0].function.name, 'run_code');

    const args = JSON.parse(result.toolCalls[0].function.arguments);
    assert.equal(args.code, 'console.log(42)');
  });

  it('should pass system prompt correctly', async () => {
    const client = createMockClient([mockResponse('OK')]);

    const agent = new TestableAgent({
      name: 'test',
      systemPrompt: 'You are a test agent with specific instructions.',
      llmClient: client,
    });

    await agent.process([{ role: 'user', content: 'Hello' }]);

    const call = client.chat.completions.create.mock.calls[0];
    const messages = call.arguments[0].messages;
    assert.equal(messages[0].role, 'system');
    assert.ok(messages[0].content.includes('test agent with specific instructions'));
  });

  it('should track token usage', async () => {
    const client = createMockClient([
      mockResponse('Response', {
        usage: { prompt_tokens: 250, completion_tokens: 100, total_tokens: 350 },
      }),
    ]);

    const agent = new TestableAgent({
      name: 'test',
      systemPrompt: 'Test',
      llmClient: client,
    });

    const result = await agent.process([{ role: 'user', content: 'Test' }]);
    assert.equal(result.usage.prompt_tokens, 250);
    assert.equal(result.usage.completion_tokens, 100);
    assert.equal(result.usage.total_tokens, 350);
  });

  it('should handle multiple sequential calls', async () => {
    const client = createMockClient([
      mockResponse('First response'),
      mockResponse('Second response'),
    ]);

    const agent = new TestableAgent({
      name: 'test',
      systemPrompt: 'Test',
      llmClient: client,
    });

    const r1 = await agent.process([{ role: 'user', content: 'First' }]);
    const r2 = await agent.process([{ role: 'user', content: 'Second' }]);

    assert.equal(r1.content, 'First response');
    assert.equal(r2.content, 'Second response');
    assert.equal(client.chat.completions.create.mock.callCount(), 2);
  });
});
