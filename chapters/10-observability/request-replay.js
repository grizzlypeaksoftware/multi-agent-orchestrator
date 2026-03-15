/**
 * Chapter 10: Request Replay
 *
 * Record interactions and replay them for debugging.
 * Captures inputs, outputs, and timing so you can reproduce issues.
 *
 * Run: node request-replay.js
 */

/**
 * Records orchestrator interactions for later replay.
 */
export class Recorder {
  constructor() {
    this.recordings = new Map();
  }

  /**
   * Start recording a request.
   */
  startRecording(requestId) {
    const recording = {
      requestId,
      startTime: Date.now(),
      steps: [],
    };
    this.recordings.set(requestId, recording);
    return recording;
  }

  /**
   * Record a step in the request lifecycle.
   */
  recordStep(requestId, { name, input, output, duration, metadata }) {
    const recording = this.recordings.get(requestId);
    if (!recording) return;

    recording.steps.push({
      name,
      timestamp: Date.now(),
      input,
      output,
      duration,
      metadata,
    });
  }

  /**
   * Finish recording and return the full recording.
   */
  finishRecording(requestId) {
    const recording = this.recordings.get(requestId);
    if (!recording) return null;

    recording.endTime = Date.now();
    recording.totalDuration = recording.endTime - recording.startTime;
    return recording;
  }

  /**
   * Export a recording as JSON (for saving to file).
   */
  exportRecording(requestId) {
    return JSON.stringify(this.recordings.get(requestId), null, 2);
  }

  /**
   * Import a recording from JSON.
   */
  importRecording(json) {
    const recording = JSON.parse(json);
    this.recordings.set(recording.requestId, recording);
    return recording;
  }
}

/**
 * Replays a recorded interaction, comparing against current behavior.
 */
export class Replayer {
  /**
   * Replay a recording step by step, calling a handler for each step.
   */
  async replay(recording, handler) {
    const results = [];

    console.log(`Replaying: ${recording.requestId} (${recording.steps.length} steps)`);

    for (const step of recording.steps) {
      console.log(`  Step: ${step.name}`);

      const start = Date.now();
      let newOutput;

      try {
        newOutput = await handler(step.name, step.input);
      } catch (err) {
        newOutput = { error: err.message };
      }

      const newDuration = Date.now() - start;

      const match = JSON.stringify(step.output) === JSON.stringify(newOutput);
      results.push({
        step: step.name,
        originalOutput: step.output,
        replayOutput: newOutput,
        match,
        originalDuration: step.duration,
        replayDuration: newDuration,
      });

      console.log(`    Match: ${match ? '✓' : '✗'} | Orig: ${step.duration}ms | Replay: ${newDuration}ms`);
    }

    return results;
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('REQUEST REPLAY');
  console.log('Record interactions, then replay for debugging');
  console.log('='.repeat(60));
  console.log();

  const recorder = new Recorder();

  // --- Record a request ---
  console.log('--- Recording Request ---');
  const reqId = 'req-debug-001';
  recorder.startRecording(reqId);

  // Simulate orchestrator steps
  recorder.recordStep(reqId, {
    name: 'route',
    input: { message: 'Write a quicksort function' },
    output: { agent: 'code', confidence: 0.95 },
    duration: 120,
  });
  await new Promise((r) => setTimeout(r, 50));

  recorder.recordStep(reqId, {
    name: 'agent.process',
    input: { agent: 'code', message: 'Write a quicksort function' },
    output: { content: 'function quicksort(arr) { ... }', tokens: 280 },
    duration: 850,
  });
  await new Promise((r) => setTimeout(r, 50));

  recorder.recordStep(reqId, {
    name: 'tool.run_code',
    input: { code: 'quicksort([3,1,4,1,5,9])' },
    output: { result: [1, 1, 3, 4, 5, 9], exitCode: 0 },
    duration: 45,
  });

  const recording = recorder.finishRecording(reqId);
  console.log(`Recorded ${recording.steps.length} steps in ${recording.totalDuration}ms`);

  // Export / import
  const exported = recorder.exportRecording(reqId);
  console.log(`\nExported: ${exported.length} bytes`);

  const recorder2 = new Recorder();
  const imported = recorder2.importRecording(exported);
  console.log(`Imported: ${imported.steps.length} steps`);

  // --- Replay ---
  console.log('\n--- Replaying Request ---');
  const replayer = new Replayer();

  const replayResults = await replayer.replay(imported, async (stepName, input) => {
    // Simulate current behavior (deterministic for demo)
    await new Promise((r) => setTimeout(r, 20));

    switch (stepName) {
      case 'route':
        return { agent: 'code', confidence: 0.95 }; // Same result
      case 'agent.process':
        return { content: 'function quicksort(arr) { ... }', tokens: 280 }; // Same
      case 'tool.run_code':
        return { result: [1, 1, 3, 4, 5, 9], exitCode: 0 }; // Same
      default:
        return null;
    }
  });

  const allMatch = replayResults.every((r) => r.match);
  console.log(`\nAll outputs match: ${allMatch ? '✓ Yes' : '✗ No — investigate differences'}`);

  // --- Show a mismatch scenario ---
  console.log('\n--- Replay with Mismatch ---');
  await replayer.replay(imported, async (stepName, input) => {
    await new Promise((r) => setTimeout(r, 20));

    switch (stepName) {
      case 'route':
        return { agent: 'research', confidence: 0.6 }; // Different!
      case 'agent.process':
        return { content: 'Different output', tokens: 150 };
      case 'tool.run_code':
        return { result: [1, 1, 3, 4, 5, 9], exitCode: 0 };
      default:
        return null;
    }
  });
}

demo().catch(console.error);
