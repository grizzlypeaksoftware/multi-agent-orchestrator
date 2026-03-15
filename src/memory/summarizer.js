/**
 * Conversation Summarizer — production version.
 *
 * Compresses long conversation histories using LLM summarization.
 * Keeps recent messages intact and summarizes older ones.
 */

import OpenAI from 'openai';

export class Summarizer {
  constructor({ model } = {}) {
    this.model = model || process.env.MODEL || 'gpt-4o';
    this._openai = null;
  }

  get openai() {
    if (!this._openai) this._openai = new OpenAI();
    return this._openai;
  }

  /**
   * Summarize messages into a concise recap.
   */
  async summarize(messages) {
    const transcript = messages
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const response = await this.openai.chat.completions.create({
      model: this.model,
      max_tokens: 500,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: `Summarize this conversation in 3-5 bullet points. Focus on:
- Key questions asked and answers given
- Decisions made
- Important facts or data mentioned
- Any unresolved items or follow-ups

Be concise but preserve specific details (names, numbers, decisions).`,
        },
        { role: 'user', content: transcript },
      ],
    });

    return response.choices[0].message.content;
  }

  /**
   * Compress history: summarize old messages, keep recent ones.
   */
  async compress(messages, keepRecent = 6) {
    if (messages.length <= keepRecent) return messages;

    const toSummarize = messages.slice(0, -keepRecent);
    const toKeep = messages.slice(-keepRecent);
    const summary = await this.summarize(toSummarize);

    return [
      { role: 'system', content: `Previous conversation summary:\n${summary}` },
      ...toKeep,
    ];
  }
}
