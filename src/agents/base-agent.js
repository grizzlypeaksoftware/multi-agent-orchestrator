/**
 * Base Agent — the contract all specialist agents implement.
 *
 * Encapsulates the agent loop: send messages, handle tool calls,
 * repeat until the model is done.
 */

import OpenAI from 'openai';

export class BaseAgent {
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

  getDefinition() {
    return { name: this.name, description: this.description };
  }

  async process(messages, context = {}) {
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

      if (response.usage) {
        totalTokens.prompt += response.usage.prompt_tokens;
        totalTokens.completion += response.usage.completion_tokens;
      }

      if (choice.finish_reason === 'stop') {
        return { content: choice.message.content, toolCalls: allToolCalls, usage: totalTokens };
      }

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

        allToolCalls.push({ name: tc.function.name, args, result });
        fullMessages.push({ role: 'tool', tool_call_id: tc.id, content: result });
      }

      if (iteration >= this.maxIterations) {
        return {
          content: `[Agent "${this.name}" reached max iterations (${this.maxIterations})]`,
          toolCalls: allToolCalls,
          usage: totalTokens,
        };
      }
    }
  }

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
