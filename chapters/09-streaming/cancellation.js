/**
 * Chapter 9: Cancellation
 *
 * Uses AbortController to cancel in-flight LLM requests.
 * Essential for UX: users should be able to stop generation.
 *
 * This demo uses simulated streaming (no API needed) to show
 * the cancellation pattern cleanly.
 *
 * Run: node cancellation.js
 */

/**
 * Simulate a streaming LLM response that respects AbortSignal.
 */
async function* simulateStream(text, { signal, delayMs = 50 } = {}) {
  const words = text.split(' ');

  for (const word of words) {
    // Check for cancellation before each token
    if (signal?.aborted) {
      return;
    }

    await delay(delayMs, signal);
    yield word + ' ';
  }
}

/**
 * Cancellable delay that cleans up its abort listener.
 */
function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Consume a stream with cancellation support.
 * Returns the partial result collected before cancellation.
 */
async function consumeWithCancel(stream, { signal } = {}) {
  let collected = '';

  try {
    for await (const token of stream) {
      if (signal?.aborted) break;
      collected += token;
      process.stdout.write(token);
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      // Expected — cancellation is not an error
    } else {
      throw err;
    }
  }

  return collected;
}

/**
 * Pattern: Cancel after timeout
 */
async function cancelAfterTimeout() {
  console.log('--- Cancel After Timeout (500ms) ---');

  const controller = new AbortController();
  setTimeout(() => controller.abort(), 500);

  const text = 'This is a long response that will be cut short because ' +
    'the user set a timeout of 500 milliseconds and we will not finish ' +
    'generating all of these tokens before that deadline arrives.';

  process.stdout.write('  ');
  const partial = await consumeWithCancel(
    simulateStream(text, { signal: controller.signal }),
    { signal: controller.signal }
  );

  console.log();
  console.log(`  [Cancelled — got ${partial.split(' ').length} words]`);
  console.log();
}

/**
 * Pattern: Cancel on condition (e.g., found what we need)
 */
async function cancelOnCondition() {
  console.log('--- Cancel When Answer Found ---');

  const controller = new AbortController();

  const text = 'Let me think about this step by step. First we need to ' +
    'consider the requirements. ANSWER: 42. Now let me elaborate further ' +
    'on why this is correct and provide additional context.';

  process.stdout.write('  ');
  let collected = '';

  try {
    for await (const token of simulateStream(text, { signal: controller.signal })) {
      collected += token;
      process.stdout.write(token);

      // Cancel once we find the answer
      if (collected.includes('ANSWER:')) {
        // Grab the answer value
        const match = collected.match(/ANSWER:\s*(\S+)/);
        if (match) {
          controller.abort();
          break;
        }
      }
    }
  } catch (err) {
    if (err.name !== 'AbortError') throw err;
  }

  console.log();
  console.log(`  [Found answer early — cancelled remaining generation]`);
  console.log();
}

/**
 * Pattern: Race multiple agents, cancel losers
 */
async function raceAgents() {
  console.log('--- Race Two Agents (first to finish wins) ---');

  const controller1 = new AbortController();
  const controller2 = new AbortController();

  const fast = 'Quick answer: yes.';
  const slow = 'Let me provide a thorough analysis of this question by ' +
    'examining multiple perspectives and considering various factors.';

  const results = await Promise.race([
    consumeWithCancel(
      simulateStream(fast, { signal: controller1.signal, delayMs: 30 }),
      { signal: controller1.signal }
    ).then((r) => { controller2.abort(); return { agent: 'fast', result: r }; }),

    consumeWithCancel(
      simulateStream(slow, { signal: controller2.signal, delayMs: 30 }),
      { signal: controller2.signal }
    ).then((r) => { controller1.abort(); return { agent: 'slow', result: r }; }),
  ]);

  console.log();
  console.log(`  [Winner: ${results.agent} — cancelled the other]`);
  console.log();
}

/**
 * Pattern: User-initiated cancel (simulated with setTimeout)
 */
async function userCancel() {
  console.log('--- Simulated User Cancel (press Ctrl+C equivalent) ---');

  const controller = new AbortController();

  // Simulate user pressing cancel after 300ms
  const cancelTimer = setTimeout(() => {
    console.log('\n  [User pressed cancel]');
    controller.abort();
  }, 300);

  const text = 'I am going to give you a very long and detailed explanation ' +
    'of how multi-agent systems work and why they are useful for building ' +
    'complex AI applications that need to coordinate multiple specialists.';

  process.stdout.write('  ');
  const partial = await consumeWithCancel(
    simulateStream(text, { signal: controller.signal }),
    { signal: controller.signal }
  );

  clearTimeout(cancelTimer);
  console.log(`  [Partial result: ${partial.trim().split(' ').length} words collected]`);
  console.log();
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('CANCELLATION');
  console.log('AbortController patterns for stopping generation');
  console.log('='.repeat(60));
  console.log();

  await cancelAfterTimeout();
  await cancelOnCondition();
  await raceAgents();
  await userCancel();

  console.log('All cancellation patterns demonstrated.');
}

demo().catch(console.error);
