import { readFileSync, existsSync, readdirSync } from 'fs';
import { join } from 'path';

interface ExtensionContext {
  log(message: string, type?: 'info' | 'error' | 'warn' | 'debug'): void;
  getProjectDir(): string;
  getTaskContext(): TaskContext | null;
  getSetting(key: string): Promise<unknown>;
}

interface TaskContext {
  readonly data: TaskData;
  addContextMessage(message: ContextMessage, updateContextInfo?: boolean): Promise<void>;
  getTaskAgentProfile(): Promise<AgentProfile | null>;
  addLogMessage(level: 'info' | 'error' | 'warning', message?: string): void;
}

interface TaskData {
  id: string;
  name: string;
}

interface ContextMessage {
  id: string;
  role: string;
  content: string;
}

interface AgentProfile {
  id: string;
  name: string;
  customInstructions?: string;
}

interface AgentStartedEvent {
  readonly mode: string;
  prompt: string | null;
  agentProfile: AgentProfile;
  systemPrompt: string | undefined;
  contextMessages: ContextMessage[];
  contextFiles: ContextFile[];
  blocked?: boolean;
}

interface AgentStepStartedEvent {
  readonly mode: string;
  readonly agentProfile: AgentProfile;
  readonly currentResponseId: string;
  readonly iterationCount: number;
  messages: ContextMessage[];
}

interface ContextFile {
  path: string;
  readOnly: boolean;
}

interface CommandDefinition {
  name: string;
  description: string;
  arguments?: CommandArgument[];
  execute: (args: string[], context: ExtensionContext) => Promise<void>;
}

interface CommandArgument {
  description: string;
  required?: boolean;
  options?: string[];
}

export default class SuperpowersExtension {
  static metadata = {
    name: 'Superpowers',
    version: '1.0.0',
    description: 'Complete software development workflow with TDD, debugging, collaboration patterns, and subagent-driven development',
    author: 'Adapted from obra/superpowers for AiderDesk',
    capabilities: ['events', 'commands'],
  };

  private skillsDir: string;
  private usingSuperpowersContent: string | null = null;

  constructor() {
    // Skills can live in ~/.aider-desk/skills/ (global) or .aider-desk/skills/ (project)
    this.skillsDir = '';
    this.usingSuperpowersContent = null;
  }

  private resolveSkillsDir(projectDir: string): string {
    const globalSkills = join(process.env.HOME || '/root', '.aider-desk', 'skills');
    const projectSkills = join(projectDir, '.aider-desk', 'skills');

    // Prefer project-level skills if they exist
    if (existsSync(join(projectSkills, 'using-superpowers', 'SKILL.md'))) {
      return projectSkills;
    }
    return globalSkills;
  }

  private loadUsingSuperpowers(): string {
    if (this.usingSuperpowersContent) return this.usingSuperpowersContent;

    const skillFile = join(this.skillsDir, 'using-superpowers', 'SKILL.md');
    if (existsSync(skillFile)) {
      this.usingSuperpowersContent = readFileSync(skillFile, 'utf-8');
      return this.usingSuperpowersContent;
    }
    return '';
  }

  private getAvailableSkills(): string[] {
    if (!existsSync(this.skillsDir)) return [];
    return readdirSync(this.skillsDir, { withFileTypes: true })
      .filter(d => d.isDirectory() && existsSync(join(this.skillsDir, d.name, 'SKILL.md')))
      .map(d => d.name);
  }

  async onLoad(context: ExtensionContext): Promise<void> {
    this.skillsDir = this.resolveSkillsDir(context.getProjectDir());
    const skills = this.getAvailableSkills();
    context.log(`Superpowers extension loaded. Found ${skills.length} skills: ${skills.join(', ')}`, 'info');
  }

  async onAgentStarted(event: AgentStartedEvent, context: ExtensionContext): Promise<Partial<AgentStartedEvent>> {
    this.skillsDir = this.resolveSkillsDir(context.getProjectDir());

    const usingSuperpowers = this.loadUsingSuperpowers();
    if (!usingSuperpowers) {
      context.log('Superpowers: using-superpowers skill not found', 'warn');
      return {};
    }

    // Extract just the instruction content (skip frontmatter)
    const contentWithoutFrontmatter = usingSuperpowers.replace(/^---[\s\S]*?---\n*/, '');

    // Inject superpowers instructions into the system prompt
    const superpowersInjection = `

<superpowers>
You have Superpowers installed — a complete software development workflow system.

**Below is your guide to using Superpowers skills:**

${contentWithoutFrontmatter}
</superpowers>
`;

    context.log('Superpowers: Injected workflow instructions into agent context', 'info');

    return {
      systemPrompt: (event.systemPrompt || '') + superpowersInjection,
    };
  }

  getCommands(context: ExtensionContext): CommandDefinition[] {
    const self = this;

    return [
      {
        name: 'superpowers',
        description: 'Show available superpowers skills and status',
        async execute(args: string[], ctx: ExtensionContext) {
          self.skillsDir = self.resolveSkillsDir(ctx.getProjectDir());
          const skills = self.getAvailableSkills();

          const taskContext = ctx.getTaskContext();
          if (taskContext) {
            if (skills.length === 0) {
              taskContext.addLogMessage('warning', 'No superpowers skills found. Install skills to ~/.aider-desk/skills/');
            } else {
              taskContext.addLogMessage('info', `🦸 Superpowers — ${skills.length} skills available:\n${skills.map(s => `  • ${s}`).join('\n')}`);
            }
          }
        },
      },
      {
        name: 'superpowers-skill',
        description: 'Show content of a specific superpowers skill',
        arguments: [
          { description: 'Skill name (e.g., brainstorming, writing-plans)', required: true },
        ],
        async execute(args: string[], ctx: ExtensionContext) {
          const skillName = args[0];
          if (!skillName) {
            ctx.getTaskContext()?.addLogMessage('warning', 'Usage: /superpowers-skill <skill-name>');
            return;
          }

          self.skillsDir = self.resolveSkillsDir(ctx.getProjectDir());
          const skillFile = join(self.skillsDir, skillName, 'SKILL.md');

          if (!existsSync(skillFile)) {
            ctx.getTaskContext()?.addLogMessage('warning', `Skill "${skillName}" not found. Available: ${self.getAvailableSkills().join(', ')}`);
            return;
          }

          const content = readFileSync(skillFile, 'utf-8');
          ctx.getTaskContext()?.addLogMessage('info', `Skill: ${skillName}\n${content.substring(0, 500)}...`);
        },
      },
    ];
  }
}
