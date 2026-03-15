/**
 * Chapter 9: Progress Indicators
 *
 * Multi-step orchestration with real-time progress events.
 * Shows how to emit progress updates during long-running workflows.
 *
 * This demo uses simulated agents (no API needed) to demonstrate
 * the progress pattern independently.
 *
 * Run: node progress-indicators.js
 */

import { EventEmitter } from 'events';

/**
 * A progress-aware orchestrator that emits events at each stage.
 *
 * Events:
 *   - plan: { steps: [...] }
 *   - step_start: { step, index, total }
 *   - step_progress: { step, index, percent, detail }
 *   - step_complete: { step, index, result }
 *   - step_error: { step, index, error }
 *   - complete: { results: [...], elapsed }
 */
class ProgressOrchestrator extends EventEmitter {
  constructor() {
    super();
  }

  /**
   * Execute a multi-step plan with progress tracking.
   * Each step is { name, fn } where fn receives a progress callback.
   */
  async execute(steps) {
    const startTime = Date.now();

    this.emit('plan', {
      steps: steps.map((s) => s.name),
      total: steps.length,
    });

    const results = [];

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];

      this.emit('step_start', {
        step: step.name,
        index: i,
        total: steps.length,
      });

      try {
        // Pass a progress callback to the step function
        const progressFn = (percent, detail) => {
          this.emit('step_progress', {
            step: step.name,
            index: i,
            percent,
            detail,
          });
        };

        // Pass previous results for context chaining
        const result = await step.fn(progressFn, results);

        this.emit('step_complete', {
          step: step.name,
          index: i,
          result,
        });

        results.push({ step: step.name, result });
      } catch (err) {
        this.emit('step_error', {
          step: step.name,
          index: i,
          error: err.message,
        });

        results.push({ step: step.name, error: err.message });
      }
    }

    const elapsed = Date.now() - startTime;
    this.emit('complete', { results, elapsed });

    return results;
  }
}

// --- Simulated agent work with progress ---

function simulateWork(durationMs, chunks = 5) {
  return async (progress) => {
    const chunkTime = durationMs / chunks;
    let output = '';

    for (let i = 1; i <= chunks; i++) {
      await new Promise((r) => setTimeout(r, chunkTime));
      const percent = Math.round((i / chunks) * 100);
      const detail = `Processing chunk ${i}/${chunks}`;
      progress(percent, detail);
      output += `[chunk-${i}] `;
    }

    return output.trim();
  };
}

// --- Pretty terminal renderer ---

function renderProgressBar(percent, width = 30) {
  const filled = Math.round((percent / 100) * width);
  const empty = width - filled;
  return `[${'█'.repeat(filled)}${'░'.repeat(empty)}] ${percent}%`;
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('PROGRESS INDICATORS');
  console.log('Multi-step orchestration with real-time progress');
  console.log('='.repeat(60));
  console.log();

  const orchestrator = new ProgressOrchestrator();

  // Attach progress listeners
  orchestrator.on('plan', ({ steps, total }) => {
    console.log(`Plan: ${total} steps → ${steps.join(' → ')}`);
    console.log();
  });

  orchestrator.on('step_start', ({ step, index, total }) => {
    console.log(`Step ${index + 1}/${total}: ${step}`);
  });

  orchestrator.on('step_progress', ({ step, percent, detail }) => {
    process.stdout.write(`\r  ${renderProgressBar(percent)} ${detail}    `);
  });

  orchestrator.on('step_complete', ({ step, result }) => {
    process.stdout.write('\r');
    console.log(`  ✓ Done: ${result}`);
    console.log();
  });

  orchestrator.on('step_error', ({ step, error }) => {
    process.stdout.write('\r');
    console.log(`  ✗ Failed: ${error}`);
    console.log();
  });

  orchestrator.on('complete', ({ results, elapsed }) => {
    const succeeded = results.filter((r) => !r.error).length;
    console.log(`Completed: ${succeeded}/${results.length} steps in ${elapsed}ms`);
  });

  // Run the pipeline
  await orchestrator.execute([
    {
      name: 'Research',
      fn: simulateWork(500, 4),
    },
    {
      name: 'Analysis',
      fn: async (progress, previousResults) => {
        progress(0, 'Starting analysis');
        await new Promise((r) => setTimeout(r, 200));
        progress(50, `Analyzing ${previousResults.length} prior result(s)`);
        await new Promise((r) => setTimeout(r, 200));
        progress(100, 'Analysis complete');
        return `Analyzed ${previousResults.length} inputs`;
      },
    },
    {
      name: 'Code Generation',
      fn: simulateWork(600, 6),
    },
    {
      name: 'Review',
      fn: async (progress) => {
        progress(0, 'Starting review');
        await new Promise((r) => setTimeout(r, 150));
        progress(50, 'Checking quality');
        await new Promise((r) => setTimeout(r, 150));
        progress(100, 'Review complete');
        return 'All checks passed';
      },
    },
  ]);
}

demo().catch(console.error);
