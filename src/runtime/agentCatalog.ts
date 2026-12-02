import type { Agent } from '../types'
import { mapGraphRoleToAgentRole } from '../lib/taskAgent'

type AgentTemplate = Omit<Agent, 'id' | 'status' | 'tasksCompleted' | 'successRate' | 'avgRuntimeMinutes'>

export const AGENT_ROLE_TEMPLATES: Record<string, AgentTemplate> = {
  debugger: {
    name: 'Debugger',
    description: 'Root cause analysis, stack trace parsing, and minimal surgical fixes.',
    role: 'debugger',
    provider: 'anthropic',
    model: 'claude-sonnet-4-6',
    tools: ['read_file', 'search_code', 'run_tests', 'edit_file', 'run_command'],
    permissionLevel: 'write',
    skills: ['skill-fix-tests', 'skill-explain-codebase'],
    temperature: 0.2,
  },
  reviewer: {
    name: 'Reviewer',
    description: 'Code review: correctness, security, performance, and maintainability.',
    role: 'reviewer',
    provider: 'anthropic',
    model: 'claude-opus-4-7',
    tools: ['read_file', 'search_code', 'fetch_context'],
    permissionLevel: 'read',
    skills: ['skill-review-pr', 'skill-explain-codebase'],
    temperature: 0.3,
  },
  'test-writer': {
    name: 'Test Writer',
    description: 'Generates unit, integration, and edge-case test suites.',
    role: 'test-writer',
    provider: 'openai',
    model: 'gpt-4o',
    tools: ['read_file', 'search_code', 'edit_file', 'create_file', 'run_tests'],
    permissionLevel: 'write',
    skills: ['skill-write-tests', 'skill-explain-codebase'],
    temperature: 0.4,
  },
  refactorer: {
    name: 'Refactorer',
    description: 'Safe incremental refactoring with test coverage at each step.',
    role: 'refactorer',
    provider: 'anthropic',
    model: 'claude-sonnet-4-6',
    tools: ['read_file', 'search_code', 'edit_file', 'run_tests', 'run_command'],
    permissionLevel: 'write',
    skills: ['skill-refactor', 'skill-write-tests'],
    temperature: 0.2,
  },
  builder: {
    name: 'Builder',
    description: 'Implements features and fixes from graph task specifications.',
    role: 'general',
    provider: 'anthropic',
    model: 'claude-sonnet-4-6',
    tools: ['read_file', 'search_code', 'edit_file', 'run_tests', 'run_command'],
    permissionLevel: 'write',
    skills: ['skill-refactor'],
    temperature: 0.2,
  },
  planner: {
    name: 'Planner',
    description: 'Decomposes goals into dependency-ordered task graphs.',
    role: 'architect',
    provider: 'anthropic',
    model: 'claude-opus-4-7',
    tools: ['read_file', 'search_code', 'fetch_context', 'create_file'],
    permissionLevel: 'write',
    skills: ['skill-explain-codebase'],
    temperature: 0.6,
  },
  architect: {
    name: 'Architect',
    description: 'System design, ADRs, migration planning, and risk assessment.',
    role: 'architect',
    provider: 'anthropic',
    model: 'claude-opus-4-7',
    tools: ['read_file', 'search_code', 'fetch_context', 'create_file'],
    permissionLevel: 'write',
    skills: ['skill-explain-codebase'],
    temperature: 0.6,
  },
  general: {
    name: 'General Agent',
    description: 'General-purpose implementation and investigation.',
    role: 'general',
    provider: 'anthropic',
    model: 'claude-sonnet-4-6',
    tools: ['read_file', 'search_code', 'edit_file', 'run_tests'],
    permissionLevel: 'write',
    skills: [],
    temperature: 0.3,
  },
}

export function agentTemplateForRole(role: string): AgentTemplate {
  return AGENT_ROLE_TEMPLATES[role] ?? {
    ...AGENT_ROLE_TEMPLATES.general,
    name: role.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
    role: mapGraphRoleToAgentRole(role),
  }
}
