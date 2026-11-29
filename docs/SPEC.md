# Board Game Table Platform: Project Spec and Agent Architecture

## 1. Vision

An AirConsole-style platform for board games. One shared big screen shows the table and board. Every player joins by scanning a QR code with their phone, and the phone becomes their private controller and hand. No app install, no physical box needed. First targets: Splendor and Azul. Long-term goal: make it trivially easy to create your own board games as small rules modules.

The motivation is personal: wanting to play a board game when nobody has the box. This is a passion project, built for the joy of it, not as a portfolio piece.

## 2. Core Concepts

- **Host screen**: a web page opened on the big screen or laptop. Shows the lobby, the QR code, the shared board, scores, and animations.
- **Controller**: a mobile web page opened by scanning the QR code. Shows private information such as hidden cards, and the buttons for the player's actions.
- **Room**: a short-lived session with a four-letter code. The host creates it, players join it.
- **Game module**: a self-contained package that defines one game's rules, state, legal actions, and views. The platform knows nothing about specific games.
- **Authoritative server**: the server owns the true game state. Phones only send intended actions. The server validates them, updates state, and sends each client only the view it is allowed to see. This is what makes hidden information safe.

## 3. Architecture

### Runtime

- Runs locally on a laptop on the home network, with an option to deploy to the web later.
- Server: TypeScript on Bun, using WebSockets for real-time messaging.
- Clients: two small React web apps written in TypeScript, one for host and one for controller, both served by the same server.
- QR code encodes the local network address plus the room code, generated on the host screen.

### Shared Packages

- **protocol**: typed message definitions between server and clients. Single source of truth.
- **engine**: the generic game loop. Takes a game module, applies actions, handles turn order, produces per-player views.
- **games/**: one folder per game, each exporting a module with setup, legal actions, apply action, per-player view, and end-of-game check.

### Game Module Contract

Each module exports pure functions with no network or UI code. Setup builds the initial state from the player count. Legal actions lists what a given player may do. Apply takes a state and an action and returns a new state. View takes a state and a player and returns what that player may see. Winner check returns the result when the game ends. Keeping them free of network and UI code keeps each rules file small and easy for you to read and check by hand.

### Reconnection

Players are identified by a token stored on their phone, so a phone that locks or refreshes rejoins the same seat.

## 4. Milestones

1. **Skeleton**: Bun server, WebSocket connection, host page and controller page that say hello to each other.
2. **Lobby**: create room, show QR code, phones join, names and seats appear on the big screen.
3. **Engine**: generic turn loop, action validation, per-player views, tried out with a trivial toy game such as a counter or tic-tac-toe.
4. **First real game**: Splendor rules module, checked by reading it and playing it with friends.
5. **Splendor UI**: host board rendering and phone hand and action screens.
6. **Polish**: reconnection, animations, sound, error handling.
7. **Second game**: Azul, to prove that the module contract really is generic.
8. **Game authoring kit**: templates and docs so that writing a new game takes an afternoon.

## 5. Non-Goals for Version One

- Accounts, login, or persistent profiles.
- Matchmaking or public lobbies.
- Bots and AI opponents.
- Licensed artwork. Use original or placeholder visuals.

## 6. Agent Architecture

The goal is many small agents, each doing exactly one small task, such as writing a single file. An orchestrator session plans and delegates. Workers never see the whole project, only their brief. This keeps each context small, cheap, and focused, and lets several workers run in parallel.

### Roles

- **Orchestrator**: the main Claude Code session. Reads this spec, keeps the task board, spawns workers, merges results. It never writes feature code itself.
- **Architect agent**: turns a milestone into a list of one-file tasks, each with an exact file path and the function signatures it must export.
- **File-writer agents**: one per file. Input is a brief that names the file, the contract, and the neighbouring types to import. Output is that one file and nothing else.
- **Rules agent**: reads a board game's rulebook text and produces the rules module for it, which you then review.
- **UI agent**: builds one screen or component at a time, host or controller.
- **Reviewer agent**: fresh eyes on one finished file or diff. Checks it against the contract and flags bugs. Never edits.
- **Integrator agent**: runs the type check and starts the server after each batch to confirm it still boots, and reports failures back to the orchestrator.

### Working Rules

1. Contracts first. The protocol package and the game module interface are written and frozen before any worker starts, so parallel files fit together.
2. One task, one file, one owner. Two workers never edit the same file.
3. Every task brief states its acceptance check, such as a clean type check or a described manual check you can do in the browser. There are no automated tests in version one.
4. Workers in the same wave run in parallel. A wave only starts once the previous wave's checks pass.
5. Failures go back to the orchestrator, which writes a sharper brief and retries, rather than letting workers wander.

### How to Set It Up in Claude Code

- Define each role as a subagent: a markdown file in the project's .claude/agents folder with a name, a description of when to use it, an optional tool allowlist, and a system prompt. Give reviewers read-only tools.
- Put the frozen contracts and conventions in the project's CLAUDE.md so every worker inherits them.
- Keep a TASKS.md board in the repo with one line per task: id, file path, status, and which wave it belongs to.
- Start with one wave of about three or four parallel workers and scale up once the briefs prove reliable.

### Step Zero: The Grill Session

Before any code, start a session whose only job is to interview you about the project. The agent asks one question at a time and waits for your answer. Its goal is to shrink the project into small chunks, so each worker agent gets a tiny context and one clear task.

1. Scope: what must the first playable version do, and what can wait?
2. Game choice: Splendor or Azul first, and which rules are in or out for the first version?
3. Screens: what does the big screen show, and what does each phone show?
4. Join flow: how a player scans, names themselves, and picks a seat.
5. Look and feel: placeholder shapes and colours, or something more designed?
6. Order of work: which slice should be playable first, even if it is ugly?
7. Chunking: for each slice, which files exist and what does each one export?

The output is a TASKS.md board where every line is one file, one owner, and a one-sentence acceptance check. Nothing starts building until you approve the board.

### Grill Session Answers

These decisions came out of the grill session and override anything earlier in this spec.

- **First game: Low Four.** The builder's own card game in the traditional Golf and Cambio family. Chosen because it is the simplest: four face-down cards each, two peeked at the start, draw and swap or discard, call the last round to end it. It has hidden information but almost no card data or art. Splendor and Azul come later.
- **Big screen shows as much as possible**: the draw pile, the discard pile, every player's cards face down so card counts are visible, and a running score per player.
- **Phone shows as little as possible**: the player's four cards, small, which grow larger when an action needs picking one, plus action buttons such as draw, swap, discard and call the last round.
- **Memory is the game**: cards stay face down except the two seen at the start and any peek granted by a card ability.
- **Join flow**: scan the QR code, type a name, get a seat. The host presses a start button once everyone is in. A player who refreshes or locks their phone rejoins the same seat.
- **Look and feel**: plain cards with a number and, where relevant, the ability word such as swap or pick. Simple colours only. No animations until later.
- **No automated tests in version one.** The builder reads every line and playtests with friends. Language: TypeScript everywhere, with React for the host and phone screens and Bun for the server. Agents write the files and the builder reviews them, so one language with shared types means the type check catches mismatched messages before review.

### Build Order for Low Four

1. Lobby with QR join and the start button.
2. Deal the cards and show them on both the big screen and the phones.
3. One full turn: draw a card, then swap it or discard it.
4. Card abilities such as peek and swap.
5. Calling the last round, playing it out, and scoring.
6. Visual polish and animations.

### Repository Structure

One repo. Each folder has one job, and each file does one thing, so any change is easy to find. Adding a game means adding one folder under games and nothing else.

- **server/**: the Bun server. Files for rooms, connections and reconnection, the game loop, and sending each player only their own view.
- **host/**: the big screen web app. Files for the lobby and QR code, the table layout, the card display, and the score display.
- **controller/**: the phone web app. Files for joining, the small hand of cards, the enlarged card picker, and the action buttons.
- **shared/**: the typed messages and the game module interface that every other folder imports.
- **games/low-four/**: one folder for Low Four with separate files for the deck, setup, the rules and legal actions, the turn actions, the card abilities, the scoring, and the per-player view.
- **games/** (later): a sibling folder for each new game, such as splendor or azul, following the same file layout as Low Four.
- **docs/**: this spec, the TASKS.md board, and the CLAUDE.md conventions file.

### Local-First Deployment

Version one runs entirely on the builder's laptop. No cloud, no accounts, no hosting.

- **How phones connect**: the laptop and the phones join the same Wi-Fi. The server listens on all network interfaces, not only localhost, and works out the laptop's local address, for example 192.168.1.20 plus a port. The host screen shows that address as a QR code together with the room code. Scanning it opens the controller page in the phone's browser. No app install.
- **Server requirements**: bind to all interfaces, detect and display the local address on the host screen, and serve both the host page and the controller page from the same port.
- **First-run catch**: the laptop's firewall may ask to allow incoming connections the first time. Allow it for private networks.
- **Known limit**: some networks block devices from talking to each other, which is called client isolation. At home with a normal router this is not a problem. In a coworking space it very likely is.

### Next Step: Beating Client Isolation

The builder wants to play with coworkers in a coworking space, where the Wi-Fi is probably isolated. Right after the local version works, a dedicated research step looks at ways around isolation and picks one. The options to investigate are: the laptop's own hotspot that phones join directly, a phone hotspot as the network, a tunnel that gives the local server a public web address, and a small hosted relay on a service such as Render with the web pages on Netlify. This section gets filled in once that research is done.

The work order is therefore: build and test locally on home Wi-Fi first, then solve isolation before the first coworking session.

## 7. Skills to Use

Skills are folders of instructions that Claude Code loads when relevant. They are distributed through plugin marketplaces. [Anthropic's official marketplace](https://code.claude.com/docs/en/skills), claude-plugins-official, is added to Claude Code automatically, and more marketplaces can be added with the plugin marketplace add command.

Principle: reuse before you build. Search for an existing skill first, and write a custom one only when nothing fits.

- **find-skills (Vercel Labs)**: the skill that finds other skills. Install it with npx skills add https://github.com/vercel-labs/skills --skill find-skills. Then npx skills find with a keyword searches the open skills ecosystem indexed at skills.sh, and npx skills add installs a match straight from GitHub.
- **claude-find-skill (community alternative)**: searches the official plugin marketplace, GitHub, and curated awesome-lists, skips skills you already have, and returns the top five matches with links.
- Search topics to try: Bun, TypeScript, WebSocket servers, QR codes, mobile web controllers, game state machines, and frontend design.

* **skill-creator**: for when no existing skill fits and you want to make your own. Install it with /plugin install skill-creator@claude-plugins-official.
* **Anthropic skills marketplace**: add it with /plugin marketplace add anthropics/skills, then install plugins from it, for example document-skills.
* **Community directories**: skills.sh installs community skills with npx skills add owner/repo. Treat these like any third-party code and read a skill before enabling it.
* **Frontend design skill**: useful for the host screen and phone UI, since it targets polished web interfaces.
* **Custom skills worth writing yourself**: only after find-skills comes up empty. Two candidates: a new-game-module skill that encodes the module contract, and a game-from-rulebook skill that walks an agent from rules text to a rules module. Use skill-creator to build them.

## 8. Tonight's Plan

1. Run the grill session (section 6) and turn your answers into a task board of small one-file tasks. Install find-skills and use it to look for existing skills for a Bun, TypeScript, WebSocket project before writing any custom ones.
2. Have the architect agent freeze the protocol package and the game module interface, based on the grill session answers.
3. Create the subagent definitions and the TASKS.md board.
4. Run wave one: Bun server skeleton, WebSocket plumbing, host and controller hello pages, in parallel.
5. Run wave two: lobby, QR code, and room joining.
6. Run wave three: the generic engine with a toy game.
7. If usage remains, start the Splendor rules module with the rules agent, and review it line by line.
