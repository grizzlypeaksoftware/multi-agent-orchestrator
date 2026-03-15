/**
 * Chapter 11: Evaluation Framework
 *
 * Measure agent quality beyond pass/fail.
 * Scores: relevance, completeness, accuracy, format compliance.
 *
 * Run: node evaluation.js
 */

/**
 * Evaluation criteria and scoring.
 */
export class Evaluator {
  constructor(criteria = []) {
    this.criteria = criteria.length ? criteria : [
      { name: 'relevance', weight: 0.3, description: 'Is the response relevant to the query?' },
      { name: 'completeness', weight: 0.25, description: 'Does it fully answer the question?' },
      { name: 'accuracy', weight: 0.25, description: 'Is the information correct?' },
      { name: 'format', weight: 0.2, description: 'Is the response well-formatted?' },
    ];
  }

  /**
   * Score a single response against expected output.
   * Returns scores per criterion and a weighted total.
   */
  score(response, expected, checks = {}) {
    const scores = {};

    // Relevance: does the response mention key terms?
    if (checks.keyTerms) {
      const found = checks.keyTerms.filter((t) =>
        response.toLowerCase().includes(t.toLowerCase())
      );
      scores.relevance = found.length / checks.keyTerms.length;
    } else {
      scores.relevance = response.length > 10 ? 0.8 : 0.2;
    }

    // Completeness: does it cover all required points?
    if (checks.requiredPoints) {
      const found = checks.requiredPoints.filter((p) =>
        response.toLowerCase().includes(p.toLowerCase())
      );
      scores.completeness = found.length / checks.requiredPoints.length;
    } else {
      scores.completeness = response.length > 50 ? 0.8 : 0.4;
    }

    // Accuracy: check against expected answer if provided
    if (expected) {
      const expectedTerms = expected.split(/\s+/).filter((t) => t.length > 3);
      const found = expectedTerms.filter((t) =>
        response.toLowerCase().includes(t.toLowerCase())
      );
      scores.accuracy = found.length / Math.max(expectedTerms.length, 1);
    } else {
      scores.accuracy = 0.7; // Assume reasonable if no expected answer
    }

    // Format: check structure
    scores.format = 1.0;
    if (checks.maxLength && response.length > checks.maxLength) scores.format -= 0.3;
    if (checks.minLength && response.length < checks.minLength) scores.format -= 0.3;
    if (checks.mustIncludeCode && !response.includes('function') && !response.includes('const')) {
      scores.format -= 0.4;
    }

    // Weighted total
    const total = this.criteria.reduce((sum, c) => {
      return sum + (scores[c.name] || 0) * c.weight;
    }, 0);

    return {
      scores,
      total: Math.round(total * 100) / 100,
      pass: total >= 0.6,
    };
  }

  /**
   * Run a full evaluation suite.
   */
  evaluate(testCases) {
    const results = testCases.map((tc) => {
      const result = this.score(tc.response, tc.expected, tc.checks);
      return {
        name: tc.name,
        ...result,
      };
    });

    const avgScore = results.reduce((sum, r) => sum + r.total, 0) / results.length;
    const passRate = results.filter((r) => r.pass).length / results.length;

    return {
      results,
      summary: {
        totalTests: results.length,
        passed: results.filter((r) => r.pass).length,
        failed: results.filter((r) => !r.pass).length,
        averageScore: Math.round(avgScore * 100) / 100,
        passRate: `${Math.round(passRate * 100)}%`,
      },
    };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('EVALUATION FRAMEWORK');
  console.log('Measure agent quality beyond pass/fail');
  console.log('='.repeat(60));
  console.log();

  const evaluator = new Evaluator();

  const testCases = [
    {
      name: 'Quicksort explanation',
      response: 'Quicksort is a divide-and-conquer sorting algorithm that picks a pivot element, partitions the array around it, and recursively sorts the sub-arrays. Average time complexity is O(n log n).',
      expected: 'Quicksort divide conquer pivot partition recursive O(n log n)',
      checks: {
        keyTerms: ['quicksort', 'pivot', 'partition', 'recursive'],
        requiredPoints: ['divide', 'conquer', 'complexity'],
      },
    },
    {
      name: 'Code generation',
      response: 'function fibonacci(n) {\n  if (n <= 1) return n;\n  return fibonacci(n-1) + fibonacci(n-2);\n}',
      expected: 'function fibonacci recursive',
      checks: {
        keyTerms: ['fibonacci', 'function'],
        mustIncludeCode: true,
      },
    },
    {
      name: 'Vague response (should fail)',
      response: 'Sure, I can help with that.',
      expected: 'A detailed explanation of the observer pattern with examples',
      checks: {
        keyTerms: ['observer', 'pattern', 'subscribe', 'notify'],
        requiredPoints: ['subject', 'observer', 'notify'],
        minLength: 100,
      },
    },
    {
      name: 'Good research answer',
      response: 'The Observer pattern is a behavioral design pattern. A Subject maintains a list of Observers and notifies them automatically when state changes. Common in event systems, MVC frameworks, and reactive programming. Example: addEventListener in the DOM.',
      expected: 'Observer pattern behavioral Subject Observers notify state changes',
      checks: {
        keyTerms: ['observer', 'pattern', 'subject', 'notify'],
        requiredPoints: ['behavioral', 'state', 'notify'],
      },
    },
  ];

  const evaluation = evaluator.evaluate(testCases);

  // Print results
  console.log('--- Test Results ---');
  for (const r of evaluation.results) {
    const icon = r.pass ? '✓' : '✗';
    console.log(`  ${icon} ${r.name}: ${(r.total * 100).toFixed(0)}%`);
    for (const [criterion, score] of Object.entries(r.scores)) {
      const bar = '█'.repeat(Math.round(score * 10)) + '░'.repeat(10 - Math.round(score * 10));
      console.log(`      ${criterion.padEnd(14)} ${bar} ${(score * 100).toFixed(0)}%`);
    }
  }

  console.log('\n--- Summary ---');
  console.log(JSON.stringify(evaluation.summary, null, 2));
}

demo().catch(console.error);
