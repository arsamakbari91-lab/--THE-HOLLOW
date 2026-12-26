# THE HOLLOW — Browser Co-op Alpha

A browser-first, first-person horror co-op prototype for exactly three players. The included build is an **alpha foundation**, not the finished 20-minute campaign.

## Run locally

1. Install Node.js 20+.
2. In this folder run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:8080` in a modern desktop browser.

The server exposes `GET /health` for deployment health checks.

## Publish a shareable browser link

This project needs a Node host that supports persistent WebSocket connections. Static-only hosting (for example, a plain static Pages site) will not run the multiplayer server.

### Render deployment

1. Create/sign in to a Render account.
2. Choose **New → Blueprint** and connect/upload this project repository.
3. Render reads `render.yaml`, installs dependencies and starts the WebSocket server.
4. Wait for the service to become healthy at `/health`.
5. Share the resulting `https://…onrender.com` address with the other two players.

The first request after an idle period may take time on a free host. Hosting plans and availability can change. Do not share a local `localhost` address; it only works on the computer running the server.

## Included in this alpha

- Browser-based Three.js first-person scene, fog, shadows, village lane, chapel, forest and clue props.
- Start menu, settings, room creation/join by code, three-player lobby, unique character selection and ready gate.
- Node.js WebSocket room server with a three-player cap and basic position relay.
- 20-minute session timer, basic clue interaction and supplied horror music.
- Approximate GLB character blockouts and supplied reference images.

## Known limitations — please read

- The character GLBs are approximate, unrigged blockouts; no production character animation or exact likeness is included.
- Multiplayer is an early connection/state-relay foundation. There is no robust reconnect flow, authoritative enemy simulation, synchronized clue inventory, anti-cheat validation or persistent campaign state yet.
- The level is a procedural first environment, not a fully authored 20-minute campaign with six completed chapters/puzzles.
- Audio is currently the supplied music track; positional sound effects, voice, layered ambience and final mixing are not complete.
- The project has not yet been validated with three remote players across Windows and macOS browsers. It is not guaranteed bug-free.
- The browser loads Three.js modules from jsDelivr and fonts from Google Fonts, so those external services must be reachable.

## Controls

- `W A S D`: move
- Mouse: look around (click the game to capture the pointer)
- `Shift`: run
- `E`: interact with a nearby clue
- `Esc`: pause

## Project structure

- `public/`: browser client and assets
- `server.js`: HTTP + WebSocket room server
- `render.yaml`: Render Blueprint deployment configuration
