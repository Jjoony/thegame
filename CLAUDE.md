# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

"The Game" is a multiplayer card game (based on the cooperative card game "The Game") with a Node.js WebSocket server and a jQuery Mobile web frontend. UI is in Korean.

## Running the Server

```bash
node server/server.js
```

The server runs on port 60083 using the `websocket` npm module with `echo-protocol` subprotocol. No build step required.

The frontend is static HTML/JS/CSS in `public_html/` and needs to be served via an HTTP server. The client WebSocket URL is configured in `public_html/scripts/websocket.js`.

## Architecture

### Server (`server/server.js`)
Single-file WebSocket server managing all game state in-memory (no database). Key data structures:
- `clients[]` — active WebSocket connections, each tagged with `connID` (MD5 hash)
- `rooms[]` — game rooms containing players, deck, slots, and turn state

The server handles a JSON message protocol with these packet types: `login`, `roomlist`, `create`, `join`, `submit`, `chat`, `turnend`, `leave`, `update`.

### Frontend (`public_html/`)
jQuery Mobile (1.4.5) single-page app with 4 pages: `#gameintro` (login), `#gamelist` (room list), `#gamemain` (game board), `#errpopup`.

Key client scripts:
- `scripts/websocket.js` — WebSocket connection and message routing
- `scripts/gamescript.js` — game UI logic and event handlers
- `scripts/wspacket.js` — JSON packet builders for server communication
- `scripts/global.js` — shared global variables
- `scripts/cards.js` — card display utilities

There is a `public_html/v2/` directory with an alternate frontend version using the same script structure.

### Game Rules
- 98-card deck (2–99), 4 slots initialized to `[1, 1, 99, 99]`
- Slots 1–2: cards must be placed in ascending order; Slots 3–4: descending order
- Expansion rule: cards 22, 33, 44, 55, 66, 77 trigger "slot on fire" (reverse direction allowed)
- Max 5 players per room; hand size varies by player count (6–8 cards)

## Dependencies

Installed via npm (no `package.json` in root — dependencies live directly in `node_modules/`):
- `websocket` — WebSocket server
- `js-md5` — connection ID generation
- `rsmq` — Redis message queue (not actively used)

## Server Variants

- `server/server.js` — primary/active server
- `server/serverv2.js` — alternate version
- `server/thegame_svr.js` — another variant
- `server/server.js_bak` — backup

## Notes

- No build system, linter, test framework, or CI/CD configured
- All game state is ephemeral (lost on server restart)
- `public_html/temp/` directories contain nested copies of the project — these are artifacts, not active code
