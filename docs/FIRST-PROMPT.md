# First Prompt for Claude Code: Low Four Table Platform

## Before You Paste

1. Create an empty folder for the project and open a terminal in it.
2. Copy the full text of the spec doc into a file called docs/SPEC.md inside that folder. Claude Code cannot open the doc link, so it needs the text as a file.
3. Start Claude Code in that folder, then paste the prompt below.

## The Prompt

```text
You are the orchestrator for a new project. Read docs/SPEC.md fully before doing anything else. It describes an AirConsole-style board game platform: a big host screen shows the table, and players join by scanning a QR code and use their phones as minimal controllers. The first game is Low Four. Everything runs locally on my laptop over the same Wi-Fi. Ignore the client isolation research for now.

Rules for this project:
- Language: TypeScript everywhere. React for the host screen and the phone controller. Bun for the server. Use Bun's built-in WebSocket support.
- No automated tests in version one. Do not write test files. Acceptance checks are a clean type check, the server booting, or a short manual check I can do in the browser.
- Use the repository structure in the spec: server, host, controller, shared, games/low-four, docs. Each folder has one job and each file does one thing.
- Prefer small files. A worker agent writes exactly one file per task.

Your job right now is NOT to write feature code. Do these steps in order and stop after step 4:

1. Check whether a skill-finding skill is available. If not, tell me how to install find-skills from Vercel Labs and wait for me. Then use it to look for existing skills useful for a Bun, TypeScript, React, WebSocket project, and show me the top matches with links. Do not install any without my approval.
2. Create CLAUDE.md in the project root with the conventions above, the repo structure, and the one-task-one-file rule, so every sub-agent inherits them.
3. Create .claude/agents with these subagent definitions: architect (turns a milestone into one-file tasks, each with a file path and the exported function signatures), file-writer (writes exactly one file from its brief and nothing else), reviewer (read-only, checks one file against its contract), and integrator (runs the type check and boots the server). Give the reviewer read-only tools.
4. Interview me about the first milestone, one question at a time, and wait for my answer each time. The milestone is: lobby with QR join and a host start button, then dealing Low Four cards and showing them on both the big screen and the phones. Then write docs/TASKS.md as a board with one line per task: id, file path, one-sentence acceptance check, and wave number. Contracts first: wave one must define the shared message types and the game module interface.

Stop after writing TASKS.md and wait for my approval before launching any worker agents.
```

## After You Approve the Board

Tell the orchestrator to run wave one with three or four parallel file-writer agents, then have the reviewer check each file and the integrator confirm the type check passes. Read every file yourself before moving to wave two.
