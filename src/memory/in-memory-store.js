/**
 * In-Memory Store — production version.
 *
 * Fast, zero-dependency conversation storage.
 * Data is lost when the process exits. Use SQLiteStore for persistence.
 */

export class InMemoryStore {
  constructor() {
    this.conversations = new Map();
    this.context = new Map();
  }

  async getHistory(sessionId) {
    return this.conversations.get(sessionId) || [];
  }

  async append(sessionId, message) {
    if (!this.conversations.has(sessionId)) {
      this.conversations.set(sessionId, []);
    }
    this.conversations.get(sessionId).push({
      ...message,
      timestamp: Date.now(),
    });
  }

  async setHistory(sessionId, messages) {
    this.conversations.set(sessionId, messages);
  }

  async getContext(sessionId) {
    return this.context.get(sessionId) || {};
  }

  async updateContext(sessionId, updates) {
    const current = this.context.get(sessionId) || {};
    this.context.set(sessionId, { ...current, ...updates });
  }

  async deleteSession(sessionId) {
    this.conversations.delete(sessionId);
    this.context.delete(sessionId);
  }

  async listSessions() {
    return Array.from(this.conversations.keys());
  }

  async getMessageCount(sessionId) {
    const history = this.conversations.get(sessionId);
    return history ? history.length : 0;
  }
}
