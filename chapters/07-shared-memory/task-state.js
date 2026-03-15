/**
 * Chapter 7: Task State
 *
 * Tracking multi-step operations across agent boundaries.
 * When one agent starts a task and another continues it,
 * the task state keeps everything coherent.
 *
 * Run: node task-state.js
 */

import { InMemoryStore } from './in-memory-store.js';

export class TaskManager {
  constructor(store) {
    this.store = store;
  }

  async createTask(sessionId, task) {
    const ctx = await this.store.getContext(sessionId);
    const tasks = ctx.tasks || [];
    const newTask = {
      id: `task_${Date.now()}`,
      status: 'pending',
      createdAt: Date.now(),
      ...task,
    };
    tasks.push(newTask);
    await this.store.updateContext(sessionId, { tasks });
    return newTask;
  }

  async updateTask(sessionId, taskId, updates) {
    const ctx = await this.store.getContext(sessionId);
    const tasks = (ctx.tasks || []).map((t) =>
      t.id === taskId ? { ...t, ...updates, updatedAt: Date.now() } : t
    );
    await this.store.updateContext(sessionId, { tasks });
  }

  async getTasks(sessionId, status = null) {
    const ctx = await this.store.getContext(sessionId);
    const tasks = ctx.tasks || [];
    return status ? tasks.filter((t) => t.status === status) : tasks;
  }

  async getActiveTask(sessionId) {
    const tasks = await this.getTasks(sessionId, 'in_progress');
    return tasks[0] || null;
  }

  /**
   * Format tasks for agent context injection.
   */
  formatForPrompt(tasks) {
    if (tasks.length === 0) return null;
    return tasks
      .map((t) => `- [${t.status}] ${t.description}${t.result ? ` → ${t.result}` : ''}`)
      .join('\n');
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('TASK STATE MANAGEMENT');
  console.log('Track multi-step operations across agents');
  console.log('='.repeat(60));
  console.log();

  const store = new InMemoryStore();
  const tasks = new TaskManager(store);
  const sessionId = 'session-1';

  // Simulate a multi-agent workflow
  console.log('--- Creating a multi-step task ---');

  const researchTask = await tasks.createTask(sessionId, {
    description: 'Research Node.js security best practices',
    assignedAgent: 'research',
  });
  console.log(`Created: ${researchTask.id} — ${researchTask.description}`);

  // Research agent picks it up
  await tasks.updateTask(sessionId, researchTask.id, {
    status: 'in_progress',
    assignedAgent: 'research',
  });
  console.log(`Updated: ${researchTask.id} → in_progress (research agent)`);

  // Research agent completes it
  await tasks.updateTask(sessionId, researchTask.id, {
    status: 'completed',
    result: 'Found 5 key practices: input validation, HTTPS, rate limiting, JWT rotation, dependency auditing',
  });
  console.log(`Updated: ${researchTask.id} → completed`);

  // Writing agent gets a follow-up task
  const writeTask = await tasks.createTask(sessionId, {
    description: 'Write blog post based on research findings',
    assignedAgent: 'writing',
    dependsOn: researchTask.id,
  });
  console.log(`Created: ${writeTask.id} — ${writeTask.description}`);

  await tasks.updateTask(sessionId, writeTask.id, { status: 'in_progress' });
  await tasks.updateTask(sessionId, writeTask.id, {
    status: 'completed',
    result: 'Blog post drafted: "5 Node.js Security Practices You Should Implement Today"',
  });
  console.log(`Updated: ${writeTask.id} → completed`);

  // Show all tasks
  console.log('\n--- All Tasks ---');
  const allTasks = await tasks.getTasks(sessionId);
  const formatted = tasks.formatForPrompt(allTasks);
  console.log(formatted);
}

demo().catch(console.error);
