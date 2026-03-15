/**
 * Chapter 14: Critic Pattern
 *
 * One agent produces output, another reviews and scores it.
 * If the score is too low, the producer retries with feedback.
 *
 * Run: node critic-pattern.js
 */

/**
 * Producer-Critic loop: produce, review, optionally retry.
 */
export async function producerCritic({
  produce,
  critique,
  maxRounds = 3,
  minScore = 0.7,
  onRound,
}) {
  let lastOutput = null;
  let feedback = null;

  for (let round = 1; round <= maxRounds; round++) {
    // Produce (with feedback from previous round if any)
    const output = await produce({ round, feedback, previousOutput: lastOutput });
    lastOutput = output;

    // Critique
    const review = await critique(output);

    if (onRound) {
      onRound({ round, output, review });
    }

    // If good enough, return
    if (review.score >= minScore) {
      return {
        output,
        review,
        rounds: round,
        status: 'accepted',
      };
    }

    // Otherwise, use critic feedback for next round
    feedback = review.feedback;
  }

  return {
    output: lastOutput,
    review: await critique(lastOutput),
    rounds: maxRounds,
    status: 'max_rounds_reached',
  };
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('CRITIC PATTERN');
  console.log('Producer creates, critic reviews, loop until good');
  console.log('='.repeat(60));
  console.log();

  // Simulate: code agent writes code, review agent critiques
  console.log('--- Code Generation with Review ---');

  const versions = [
    // Round 1: basic but incomplete
    {
      code: 'function sort(a) { return a.sort(); }',
      issues: ['Uses native sort (mutates)', 'No comparison function', 'No input validation'],
    },
    // Round 2: better after feedback
    {
      code: 'function sort(arr) {\n  return [...arr].sort((a, b) => a - b);\n}',
      issues: ['No input validation'],
    },
    // Round 3: good
    {
      code: 'function sort(arr) {\n  if (!Array.isArray(arr)) throw new TypeError("Expected array");\n  return [...arr].sort((a, b) => a - b);\n}',
      issues: [],
    },
  ];

  const result = await producerCritic({
    produce: async ({ round, feedback }) => {
      await new Promise((r) => setTimeout(r, 50));
      const version = versions[Math.min(round - 1, versions.length - 1)];
      return { code: version.code, round };
    },

    critique: async (output) => {
      await new Promise((r) => setTimeout(r, 30));
      const version = versions.find((v) => v.code === output.code) || versions[0];
      const score = version.issues.length === 0 ? 1.0
        : version.issues.length === 1 ? 0.6
        : 0.3;

      return {
        score,
        issues: version.issues,
        feedback: version.issues.length > 0
          ? `Fix these issues: ${version.issues.join('; ')}`
          : 'Code looks good!',
      };
    },

    maxRounds: 5,
    minScore: 0.8,

    onRound: ({ round, output, review }) => {
      console.log(`  Round ${round}:`);
      console.log(`    Code: ${output.code.replace(/\n/g, ' ').substring(0, 60)}...`);
      console.log(`    Score: ${(review.score * 100).toFixed(0)}% | Issues: ${review.issues.length}`);
      if (review.issues.length) {
        for (const issue of review.issues) {
          console.log(`      - ${issue}`);
        }
      }
      console.log();
    },
  });

  console.log(`--- Result ---`);
  console.log(`  Status: ${result.status} after ${result.rounds} rounds`);
  console.log(`  Final score: ${(result.review.score * 100).toFixed(0)}%`);
  console.log(`  Final code:\n    ${result.output.code.replace(/\n/g, '\n    ')}`);
}

demo().catch(console.error);
