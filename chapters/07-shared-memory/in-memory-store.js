/**
 * Chapter 7: In-Memory Store
 *
 * The simplest memory implementation: a Map. Fast, no dependencies,
 * but lost when the process exits. Perfect for development and demos.
 */

export class InMemoryStore {
  constructor() {
    this.conversations = new Map();  // sessionId → messages[]
    this.context = new Map();        // sessionId → { userProfile, taskState, metadata }
  }

  /**
   * Get conversation history for a session.
   */
  async getHistory(sessionId) {
    return this.conversations.get(sessionId) || [];
  }

  /**
   * Append a message to a session's history.
   */
  async append(sessionId, message) {
    if (!this.conversations.has(sessionId)) {
      this.conversations.set(sessionId, []);
    }
    this.conversations.get(sessionId).push({
      ...message,
      timestamp: Date.now(),
    });
  }

  /**
   * Replace the entire history (used after summarization).
   */
  async setHistory(sessionId, messages) {
    this.conversations.set(sessionId, messages);
  }

  /**
   * Get session context (user profile, task state, etc.).
   */
  async getContext(sessionId) {
    return this.context.get(sessionId) || {};
  }

  /**
   * Update session context (merges with existing).
   */
  async updateContext(sessionId, updates) {
    const current = this.context.get(sessionId) || {};
    this.context.set(sessionId, { ...current, ...updates });
  }

  /**
   * Delete a session's data.
   */
  async deleteSession(sessionId) {
    this.conversations.delete(sessionId);
    this.context.delete(sessionId);
  }

  /**
   * List all active sessions.
   */
  async listSessions() {
    return Array.from(this.conversations.keys());
  }

  /**
   * Get the number of messages in a session.
   */
  async getMessageCount(sessionId) {
    const history = this.conversations.get(sessionId);
    return history ? history.length : 0;
  }
}
