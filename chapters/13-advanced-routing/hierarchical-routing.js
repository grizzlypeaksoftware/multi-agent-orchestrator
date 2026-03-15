/**
 * Chapter 13: Hierarchical Routing
 *
 * Sub-routers for agent clusters. A top-level router picks the domain,
 * then a domain-specific sub-router picks the specialist.
 *
 * Example: "engineering" domain has code, devops, and database agents.
 *
 * Run: node hierarchical-routing.js
 */

/**
 * Simple keyword-based router (for demo — replace with LLM in production).
 */
function keywordRoute(query, options) {
  const lower = query.toLowerCase();
  let best = { name: options[0].name, score: 0 };

  for (const opt of options) {
    let score = 0;
    for (const kw of opt.keywords) {
      if (lower.includes(kw)) score++;
    }
    if (score > best.score) {
      best = { name: opt.name, score };
    }
  }

  return best;
}

/**
 * Hierarchical router with domain clusters.
 */
export class HierarchicalRouter {
  constructor(domains) {
    this.domains = domains;
  }

  /**
   * Two-level routing: domain → agent.
   */
  route(query) {
    // Level 1: Pick the domain
    const domainOptions = this.domains.map((d) => ({
      name: d.name,
      keywords: d.keywords,
    }));

    const domain = keywordRoute(query, domainOptions);
    const domainConfig = this.domains.find((d) => d.name === domain.name);

    // Level 2: Pick the agent within the domain
    const agentOptions = domainConfig.agents.map((a) => ({
      name: a.name,
      keywords: a.keywords,
    }));

    const agent = keywordRoute(query, agentOptions);

    return {
      domain: domain.name,
      agent: agent.name,
      path: `${domain.name} → ${agent.name}`,
    };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('HIERARCHICAL ROUTING');
  console.log('Domain → Sub-router → Specialist agent');
  console.log('='.repeat(60));
  console.log();

  const router = new HierarchicalRouter([
    {
      name: 'engineering',
      keywords: ['code', 'function', 'bug', 'api', 'database', 'deploy', 'server', 'docker', 'sql', 'debug'],
      agents: [
        { name: 'code-writer', keywords: ['write', 'function', 'implement', 'create', 'algorithm'] },
        { name: 'debugger', keywords: ['bug', 'fix', 'error', 'crash', 'debug', 'failing'] },
        { name: 'devops', keywords: ['deploy', 'docker', 'server', 'ci', 'pipeline', 'kubernetes'] },
        { name: 'database', keywords: ['sql', 'database', 'query', 'table', 'schema', 'migration'] },
      ],
    },
    {
      name: 'content',
      keywords: ['write', 'blog', 'article', 'edit', 'proofread', 'documentation', 'readme', 'post'],
      agents: [
        { name: 'blog-writer', keywords: ['blog', 'post', 'article', 'story'] },
        { name: 'tech-writer', keywords: ['documentation', 'readme', 'docs', 'api', 'reference'] },
        { name: 'editor', keywords: ['edit', 'proofread', 'review', 'improve', 'rewrite'] },
      ],
    },
    {
      name: 'research',
      keywords: ['explain', 'what', 'how', 'why', 'history', 'compare', 'difference', 'learn'],
      agents: [
        { name: 'explainer', keywords: ['explain', 'what', 'how', 'works', 'means'] },
        { name: 'comparator', keywords: ['compare', 'difference', 'versus', 'better', 'pros', 'cons'] },
        { name: 'deep-dive', keywords: ['history', 'detail', 'comprehensive', 'deep', 'thorough'] },
      ],
    },
  ]);

  // Routing tree visualization
  console.log('--- Routing Tree ---');
  for (const domain of router.domains) {
    console.log(`  ${domain.name}/`);
    for (const agent of domain.agents) {
      console.log(`    ├─ ${agent.name} [${agent.keywords.slice(0, 3).join(', ')}...]`);
    }
  }
  console.log();

  // Route queries
  console.log('--- Routing Queries ---');
  const queries = [
    'Write a function to parse JSON',
    'Fix this bug in my authentication code',
    'Deploy this app to Kubernetes',
    'Write a SQL query to join two tables',
    'Write a blog post about microservices',
    'Edit this documentation for clarity',
    'Explain how WebSockets work',
    'Compare REST vs GraphQL',
    'Give me a deep history of the internet',
  ];

  for (const query of queries) {
    const result = router.route(query);
    console.log(`  "${query}"`);
    console.log(`    → ${result.path}`);
    console.log();
  }
}

demo().catch(console.error);
