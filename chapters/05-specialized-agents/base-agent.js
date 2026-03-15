/**
 * Chapter 5: Base Agent
 *
 * The base agent class establishes the contract that all specialist agents
 * follow. It encapsulates the agent loop from Chapter 2 with configuration:
 * name, system prompt, tools, model, temperature.
 *
 * This is composition, not magic — the base agent is a thin wrapper around
 * the same loop pattern we've been using since Chapter 2.
 */

import OpenAI from 'openai';

export class BaseAgent {
  /**
   * @param {object} config
   * @param {string} config.name - Short identifier (e.g. 'code', 'research')
   * @param {string} config.description - What this agent does (used by the router)
   * @param {string} config.systemPrompt - The agent's system prompt
   * @param {Array} [config.tools] - OpenAI-format tool definitions
   * @param {object} [config.toolHandlers] - Map of tool name → handler function
   * @param {string} [config.model] - Model to use (defaults to MODEL env var or gpt-4o)
   * @param {number} [config.temperature] - Sampling temperature
   * @param {number} [config.maxTokens] - Max output tokens
   * @param {number} [config.maxIterations] - Safety limit for the agent loop
   */
  constructor({
    name,
    description,
    systemPrompt,
    tools = [],
    toolHandlers = {},
    model,
    temperature,
    maxTokens = 2048,
    maxIterations = 10,
  }) {
    this.name = name;
    this.description = description;
    this.systemPrompt = systemPrompt;
    this.tools = tools;
    this.toolHandlers = toolHandlers;
    this.model = model || process.env.MODEL || 'gpt-4o';
    this.temperature = temperature;
    this.maxTokens = maxTokens;
    this.maxIterations = maxIterations;
    this._openai = null; // Lazy — created on first use
  }

  get openai() {
    if (!this._openai) this._openai = new OpenAI();
    return this._openai;
  }

  /**
   * Returns the agent's name and description for the router.
   */
  getDefinition() {
    return { name: this.name, description: this.description };
  }

  /**
   * Process a user message through the agent loop.
   *
   * @param {Array} messages - Conversation messages [{ role, content }]
   * @param {object} [context] - Optional context from previous agents
   * @returns {object} { content, toolCalls, usage }
   */
  async process(messages, context = {}) {
    // Build the full message array
    const fullMessages = [
      { role: 'system', content: this._buildSystemPrompt(context) },
      ...messages,
    ];

    let totalTokens = { prompt: 0, completion: 0 };
    let allToolCalls = [];
    let iteration = 0;

    while (true) {
      iteration++;

      const params = {
        model: this.model,
        max_tokens: this.maxTokens,
        messages: fullMessages,
      };

      if (this.tools.length > 0) params.tools = this.tools;
      if (this.temperature !== undefined) params.temperature = this.temperature;

      const response = await this.openai.chat.completions.create(params);
      const choice = response.choices[0];

      // Track token usage
      if (response.usage) {
        totalTokens.prompt += response.usage.prompt_tokens;
        totalTokens.completion += response.usage.completion_tokens;
      }

      // If the model is done, return the result
      if (choice.finish_reason === 'stop') {
        return {
          content: choice.message.content,
          toolCalls: allToolCalls,
          usage: totalTokens,
        };
      }

      // Tool use — process each tool call
      fullMessages.push(choice.message);

      for (const tc of choice.message.tool_calls || []) {
        const args = JSON.parse(tc.function.arguments);
        const handler = this.toolHandlers[tc.function.name];

        let result;
        if (handler) {
          try {
            result = await handler(args);
            if (typeof result !== 'string') result = JSON.stringify(result);
          } catch (err) {
            result = `Error: ${err.message}`;
          }
        } else {
          result = `Error: no handler for tool "${tc.function.name}"`;
        }

        allToolCalls.push({
          name: tc.function.name,
          args,
          result,
        });

        fullMessages.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: result,
        });
      }

      // Safety valve
      if (iteration >= this.maxIterations) {
        return {
          content: `[Agent "${this.name}" reached maximum iterations (${this.maxIterations})]`,
          toolCalls: allToolCalls,
          usage: totalTokens,
        };
      }
    }
  }

  /**
   * Build the system prompt, optionally incorporating context.
   */
  _buildSystemPrompt(context) {
    let prompt = this.systemPrompt;

    if (context.previousResult) {
      prompt += `\n\nContext from a previous agent:\n${context.previousResult}`;
    }

    if (context.userProfile) {
      prompt += `\n\nUser profile:\n${JSON.stringify(context.userProfile)}`;
    }

    return prompt;
  }
}
