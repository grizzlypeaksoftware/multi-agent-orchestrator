/**
 * Chapter 14: Chain of Thought Across Agents
 *
 * Planning agent creates a plan, execution agents carry it out.
 * Each agent's output feeds into the next agent's input.
 *
 * Run: node chain-of-thought.js
 */

import { EventEmitter } from 'events';

/**
 * Chain: a sequence of agent steps where each output feeds the next.
 */
export class AgentChain extends EventEmitter {
  constructor() {
    super();
  }

  /**
   * Execute a chain of agent steps.
   * Each step receives the accumulated context from previous steps.
   */
  async execute(steps, initialContext = {}) {
    const context = { ...initialContext };
    const results = [];

    this.emit('chain_start', { steps: steps.map((s) => s.name), context });

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      this.emit('step_start', { step: step.name, index: i, context });

      try {
        const result = await step.fn(context);

        // Merge result into context for next step
        Object.assign(context, result);
        results.push({ step: step.name, result, status: 'ok' });

        this.emit('step_complete', { step: step.name, index: i, result });
      } catch (err) {
        results.push({ step: step.name, error: err.message, status: 'error' });
        this.emit('step_error', { step: step.name, index: i, error: err.message });

        if (step.required !== false) {
          this.emit('chain_aborted', { step: step.name, error: err.message });
          return { results, status: 'aborted', context };
        }
      }
    }

    this.emit('chain_complete', { results, context });
    return { results, status: 'complete', context };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('CHAIN OF THOUGHT');
  console.log('Planning agent → Execution agents → Result');
  console.log('='.repeat(60));
  console.log();

  const chain = new AgentChain();

  // Event listeners
  chain.on('step_start', ({ step }) => console.log(`  → ${step}...`));
  chain.on('step_complete', ({ step, result }) => {
    const preview = JSON.stringify(result).substring(0, 80);
    console.log(`  ✓ ${step}: ${preview}`);
  });

  // Simulate: plan → research → code → review
  const result = await chain.execute([
    {
      name: 'Planner',
      fn: async (ctx) => {
        await new Promise((r) => setTimeout(r, 50));
        return {
          plan: [
            'Research sorting algorithms',
            'Implement quicksort in JavaScript',
            'Review the implementation for correctness',
          ],
          topic: ctx.query || 'sorting algorithms',
        };
      },
    },
    {
      name: 'Research Agent',
      fn: async (ctx) => {
        await new Promise((r) => setTimeout(r, 80));
        return {
          research: `Quicksort: divide-and-conquer, O(n log n) average, O(n²) worst case. ` +
            `Partition around a pivot. "${ctx.plan[0]}" completed.`,
        };
      },
    },
    {
      name: 'Code Agent',
      fn: async (ctx) => {
        await new Promise((r) => setTimeout(r, 100));
        return {
          code: `function quicksort(arr) {\n  if (arr.length <= 1) return arr;\n  const pivot = arr[0];\n  const left = arr.slice(1).filter(x => x <= pivot);\n  const right = arr.slice(1).filter(x => x > pivot);\n  return [...quicksort(left), pivot, ...quicksort(right)];\n}`,
          language: 'javascript',
        };
      },
    },
    {
      name: 'Review Agent',
      fn: async (ctx) => {
        await new Promise((r) => setTimeout(r, 60));
        return {
          review: 'Implementation is correct. Uses functional style. ' +
            'Suggestion: add in-place version for better memory efficiency.',
          approved: true,
        };
      },
    },
  ], { query: 'Implement quicksort' });

  console.log();
  console.log('--- Final Context ---');
  console.log(`  Topic: ${result.context.topic}`);
  console.log(`  Research: ${result.context.research.substring(0, 60)}...`);
  console.log(`  Code: ${result.context.code.substring(0, 40)}...`);
  console.log(`  Review: ${result.context.review}`);
  console.log(`  Approved: ${result.context.approved}`);
}

demo().catch(console.error);
