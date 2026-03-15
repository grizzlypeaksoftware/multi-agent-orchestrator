/**
 * Chapter 14: Consensus Pattern
 *
 * Multiple agents answer the same question. A judge picks the best
 * or synthesizes them into a final answer.
 *
 * Run: node consensus.js
 */

/**
 * Run multiple agents and select the best answer.
 */
export async function consensus({ agents, judge, query }) {
  // Run all agents in parallel
  const responses = await Promise.all(
    agents.map(async (agent) => {
      try {
        const result = await agent.fn(query);
        return { agent: agent.name, result, status: 'ok' };
      } catch (err) {
        return { agent: agent.name, error: err.message, status: 'error' };
      }
    })
  );

  // Judge selects or synthesizes
  const successful = responses.filter((r) => r.status === 'ok');
  const judgment = await judge(query, successful);

  return {
    responses,
    judgment,
    participantCount: agents.length,
    successfulCount: successful.length,
  };
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('CONSENSUS PATTERN');
  console.log('Multiple agents answer, judge picks the best');
  console.log('='.repeat(60));
  console.log();

  const query = 'What is the time complexity of binary search?';
  console.log(`Query: "${query}"`);
  console.log();

  const result = await consensus({
    agents: [
      {
        name: 'agent-A',
        fn: async (q) => {
          await new Promise((r) => setTimeout(r, 50));
          return {
            answer: 'Binary search has O(log n) time complexity. It works by repeatedly dividing the search interval in half.',
            confidence: 0.9,
          };
        },
      },
      {
        name: 'agent-B',
        fn: async (q) => {
          await new Promise((r) => setTimeout(r, 70));
          return {
            answer: 'The time complexity is O(log n) for search, but the array must be sorted first which is O(n log n).',
            confidence: 0.85,
          };
        },
      },
      {
        name: 'agent-C',
        fn: async (q) => {
          await new Promise((r) => setTimeout(r, 40));
          return {
            answer: 'O(log n) — each step eliminates half the remaining elements. Space complexity is O(1) for iterative, O(log n) for recursive.',
            confidence: 0.95,
          };
        },
      },
    ],

    judge: async (query, responses) => {
      await new Promise((r) => setTimeout(r, 30));

      // Simple judge: pick highest confidence, then synthesize
      const sorted = responses.sort((a, b) => b.result.confidence - a.result.confidence);
      const best = sorted[0];

      // Synthesize: combine unique information from all
      const allMentionLogN = responses.every((r) => r.result.answer.includes('log n'));
      const mentionsSorted = responses.some((r) => r.result.answer.includes('sorted'));
      const mentionsSpace = responses.some((r) => r.result.answer.includes('Space'));

      let synthesis = `Binary search has O(log n) time complexity.`;
      if (mentionsSorted) synthesis += ` Note: the array must be sorted first (O(n log n)).`;
      if (mentionsSpace) synthesis += ` Space complexity is O(1) iterative, O(log n) recursive.`;

      return {
        winner: best.agent,
        winnerConfidence: best.result.confidence,
        consensus: allMentionLogN,
        synthesis,
        method: 'highest-confidence + synthesis',
      };
    },
  });

  // Print results
  console.log('--- Agent Responses ---');
  for (const r of result.responses) {
    if (r.status === 'ok') {
      console.log(`  [${r.agent}] (${(r.result.confidence * 100).toFixed(0)}%): ${r.result.answer}`);
    } else {
      console.log(`  [${r.agent}] Error: ${r.error}`);
    }
  }

  console.log('\n--- Judgment ---');
  console.log(`  Winner: ${result.judgment.winner} (${(result.judgment.winnerConfidence * 100).toFixed(0)}%)`);
  console.log(`  Consensus on O(log n): ${result.judgment.consensus ? 'Yes' : 'No'}`);
  console.log(`  Method: ${result.judgment.method}`);
  console.log(`\n  Synthesized answer: ${result.judgment.synthesis}`);
}

demo().catch(console.error);
