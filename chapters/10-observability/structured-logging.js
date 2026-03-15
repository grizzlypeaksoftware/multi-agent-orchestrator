/**
 * Chapter 10: Structured Logging
 *
 * JSON-structured logs with correlation IDs, log levels,
 * and agent-specific context. What to log at each layer.
 *
 * Run: node structured-logging.js
 */

/**
 * Structured logger with context propagation.
 */
export class Logger {
  constructor({ level = 'info', output = 'console' } = {}) {
    this.levels = { debug: 0, info: 1, warn: 2, error: 3 };
    this.minLevel = this.levels[level] ?? 1;
    this.output = output;
    this.buffer = []; // For 'buffer' output mode
  }

  /**
   * Create a child logger with additional context fields.
   * Useful for adding requestId, agent name, etc.
   */
  child(context) {
    const child = new Logger({ level: this._levelName(), output: this.output });
    child._context = { ...this._context, ...context };
    child.buffer = this.buffer; // Share buffer with parent
    return child;
  }

  debug(message, data) { this._log('debug', message, data); }
  info(message, data) { this._log('info', message, data); }
  warn(message, data) { this._log('warn', message, data); }
  error(message, data) { this._log('error', message, data); }

  _log(level, message, data = {}) {
    if (this.levels[level] < this.minLevel) return;

    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...this._context,
      ...data,
    };

    if (this.output === 'buffer') {
      this.buffer.push(entry);
    } else {
      const line = JSON.stringify(entry);
      if (level === 'error') {
        console.error(line);
      } else {
        console.log(line);
      }
    }
  }

  _levelName() {
    return Object.entries(this.levels).find(([, v]) => v === this.minLevel)?.[0] || 'info';
  }

  getBuffer() {
    return this.buffer;
  }
}

// --- Recommended logging points ---

const LOGGING_GUIDE = {
  router: {
    info: ['Request received', 'Agent selected', 'Low confidence fallback'],
    debug: ['Classification scores', 'Prompt sent to router'],
    warn: ['All agents below threshold'],
    error: ['Router LLM call failed'],
  },
  agent: {
    info: ['Agent started', 'Agent completed', 'Tool called'],
    debug: ['System prompt', 'LLM response raw', 'Tool result'],
    warn: ['High token usage', 'Slow response'],
    error: ['Agent failed', 'Tool execution error'],
  },
  orchestrator: {
    info: ['Session started', 'Request routed', 'Response sent'],
    debug: ['Session history loaded', 'Context merged'],
    warn: ['Session history truncated', 'Rate limit approaching'],
    error: ['Unrecoverable error', 'Circuit breaker open'],
  },
};

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('STRUCTURED LOGGING');
  console.log('JSON logs with context propagation');
  console.log('='.repeat(60));
  console.log();

  // Create root logger
  const rootLogger = new Logger({ level: 'debug', output: 'buffer' });

  // Simulate a request flowing through the system
  const requestId = 'req-abc123';

  // Router layer
  const routerLog = rootLogger.child({ component: 'router', requestId });
  routerLog.info('Request received', { message: 'Write a sort function' });
  routerLog.debug('Classification scores', {
    scores: { code: 0.92, research: 0.15, writing: 0.08 },
  });
  routerLog.info('Agent selected', { agent: 'code', confidence: 0.92 });

  // Agent layer
  const agentLog = rootLogger.child({ component: 'agent', agent: 'code', requestId });
  agentLog.info('Agent started', { model: 'gpt-4o', temperature: 0.2 });
  agentLog.debug('System prompt', { promptLength: 450 });
  agentLog.info('Tool called', { tool: 'run_code', language: 'javascript' });
  agentLog.debug('Tool result', { exitCode: 0, outputLength: 120 });
  agentLog.info('Agent completed', {
    promptTokens: 450,
    completionTokens: 280,
    duration: 1200,
  });

  // Orchestrator layer
  const orchLog = rootLogger.child({ component: 'orchestrator', requestId });
  orchLog.info('Response sent', { agent: 'code', totalTokens: 730, latency: 1350 });

  // Print buffered logs
  console.log('--- Structured Log Entries ---');
  for (const entry of rootLogger.getBuffer()) {
    const icon = { debug: '·', info: '→', warn: '⚠', error: '✗' }[entry.level];
    console.log(`  ${icon} [${entry.component}] ${entry.message}`);
  }

  console.log();
  console.log('--- Raw JSON (what gets shipped to your log aggregator) ---');
  for (const entry of rootLogger.getBuffer().slice(0, 3)) {
    console.log(JSON.stringify(entry));
  }

  console.log();
  console.log('--- Logging Guide ---');
  for (const [layer, levels] of Object.entries(LOGGING_GUIDE)) {
    console.log(`\n  ${layer}:`);
    for (const [level, messages] of Object.entries(levels)) {
      console.log(`    ${level}: ${messages.join(', ')}`);
    }
  }
}

demo().catch(console.error);
