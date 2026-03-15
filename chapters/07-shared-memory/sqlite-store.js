/**
 * Chapter 7: SQLite Store
 *
 * Persistent memory using SQLite. Survives process restarts.
 * Uses better-sqlite3 for synchronous, fast operations.
 *
 * NOTE: This requires the optional dependency `better-sqlite3`.
 * Install with: npm install better-sqlite3
 * If not installed, the demo falls back to InMemoryStore.
 */

export class SQLiteStore {
  constructor(dbPath = 'memory.db') {
    // Dynamic import to keep better-sqlite3 optional
    this.dbPath = dbPath;
    this.db = null;
  }

  async init() {
    try {
      const Database = (await import('better-sqlite3')).default;
      this.db = new Database(this.dbPath);
      this.db.pragma('journal_mode = WAL');

      this.db.exec(`
        CREATE TABLE IF NOT EXISTS messages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          session_id TEXT NOT NULL,
          role TEXT NOT NULL,
          content TEXT NOT NULL,
          timestamp INTEGER NOT NULL,
          metadata TEXT
        );

        CREATE TABLE IF NOT EXISTS context (
          session_id TEXT PRIMARY KEY,
          data TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id);
      `);

      return true;
    } catch (err) {
      console.error(`SQLite not available: ${err.message}`);
      console.error('Install with: npm install better-sqlite3');
      return false;
    }
  }

  async getHistory(sessionId) {
    if (!this.db) return [];
    const rows = this.db
      .prepare('SELECT role, content, timestamp, metadata FROM messages WHERE session_id = ? ORDER BY id')
      .all(sessionId);

    return rows.map((r) => ({
      role: r.role,
      content: r.content,
      timestamp: r.timestamp,
      ...(r.metadata ? JSON.parse(r.metadata) : {}),
    }));
  }

  async append(sessionId, message) {
    if (!this.db) return;
    this.db
      .prepare('INSERT INTO messages (session_id, role, content, timestamp, metadata) VALUES (?, ?, ?, ?, ?)')
      .run(
        sessionId,
        message.role,
        message.content,
        Date.now(),
        message.metadata ? JSON.stringify(message.metadata) : null
      );
  }

  async setHistory(sessionId, messages) {
    if (!this.db) return;
    const deleteStmt = this.db.prepare('DELETE FROM messages WHERE session_id = ?');
    const insertStmt = this.db.prepare(
      'INSERT INTO messages (session_id, role, content, timestamp, metadata) VALUES (?, ?, ?, ?, ?)'
    );

    const transaction = this.db.transaction(() => {
      deleteStmt.run(sessionId);
      for (const msg of messages) {
        insertStmt.run(sessionId, msg.role, msg.content, msg.timestamp || Date.now(), null);
      }
    });
    transaction();
  }

  async getContext(sessionId) {
    if (!this.db) return {};
    const row = this.db.prepare('SELECT data FROM context WHERE session_id = ?').get(sessionId);
    return row ? JSON.parse(row.data) : {};
  }

  async updateContext(sessionId, updates) {
    if (!this.db) return;
    const current = await this.getContext(sessionId);
    const merged = { ...current, ...updates };
    this.db
      .prepare('INSERT OR REPLACE INTO context (session_id, data) VALUES (?, ?)')
      .run(sessionId, JSON.stringify(merged));
  }

  async deleteSession(sessionId) {
    if (!this.db) return;
    this.db.prepare('DELETE FROM messages WHERE session_id = ?').run(sessionId);
    this.db.prepare('DELETE FROM context WHERE session_id = ?').run(sessionId);
  }

  async listSessions() {
    if (!this.db) return [];
    const rows = this.db.prepare('SELECT DISTINCT session_id FROM messages').all();
    return rows.map((r) => r.session_id);
  }

  async getMessageCount(sessionId) {
    if (!this.db) return 0;
    const row = this.db.prepare('SELECT COUNT(*) as count FROM messages WHERE session_id = ?').get(sessionId);
    return row.count;
  }

  close() {
    if (this.db) this.db.close();
  }
}
