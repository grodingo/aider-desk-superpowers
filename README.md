# Superpowers for AiderDesk

Complete software development workflow adapted from [obra/superpowers](https://github.com/obra/superpowers) for [AiderDesk](https://github.com/hotovo/aider-desk).

## Installation

### 1. Install the extension

```bash
# Copy extension to AiderDesk extensions directory
mkdir -p ~/.aider-desk/extensions/superpowers
cp index.ts ~/.aider-desk/extensions/superpowers/
```

### 2. Install the skills

```bash
# Copy all skills to AiderDesk skills directory
cp -r writing-skills ~/.aider-desk/skills/
cp -r brainstorming ~/.aider-desk/skills/
cp -r dispatching-parallel-agents ~/.aider-desk/skills/
cp -r executing-plans ~/.aider-desk/skills/
cp -r finishing-a-development-branch ~/.aider-desk/skills/
cp -r receiving-code-review ~/.aider-desk/skills/
cp -r requesting-code-review ~/.aider-desk/skills/
cp -r subagent-driven-development ~/.aider-desk/skills/
cp -r systematic-debugging ~/.aider-desk/skills/
cp -r test-driven-development ~/.aider-desk/skills/
cp -r using-git-worktrees ~/.aider-desk/skills/
cp -r using-superpowers ~/.aider-desk/skills/
cp -r verification-before-completion ~/.aider-desk/skills/
cp -r writing-plans ~/.aider-desk/skills/
```

### 3. Enable Skills Tools

In AiderDesk: **Settings → Agent → select profile → enable "Use Skills Tools"**

### 4. Restart AiderDesk

The extension will auto-load and inject the Superpowers workflow into every agent session.

## Skills

| Skill | Description |
|-------|-------------|
| `brainstorming` | Socratic design refinement before implementation |
| `writing-plans` | Detailed implementation plans |
| `executing-plans` | Batch execution with checkpoints |
| `subagent-driven-development` | Subagents with two-stage review |
| `dispatching-parallel-agents` | Concurrent subagent workflows |
| `test-driven-development` | RED-GREEN-REFACTOR cycle |
| `systematic-debugging` | 4-phase root cause process |
| `verification-before-completion` | Verify before declaring done |
| `requesting-code-review` | Pre-review checklist |
| `receiving-code-review` | Responding to feedback |
| `using-git-worktrees` | Parallel development branches |
| `finishing-a-development-branch` | Merge/PR/discard workflow |
| `writing-skills` | Create new skills |
| `using-superpowers` | Introduction to the skills system |

## How it works

The extension (`index.ts`) hooks into AiderDesk's `onAgentStarted` event and injects the `using-superpowers/SKILL.md` content into the system prompt. This ensures the agent automatically checks for relevant skills before every task.

Skills are adapted to use AiderDesk tool names (`skills---activate_skill`, `todo---set_items`, `power---bash`, etc.) instead of Claude Code tool names.

## Commands

- `/superpowers` — List available skills and status
- `/superpowers-skill <name>` — Show content of a specific skill

## License

MIT — Original work by [Jesse Vincent](https://github.com/obra). AiderDesk adaptation.
