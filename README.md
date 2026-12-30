# Chaos Cards

**Play Smart. Trust Nobody.**

Chaos Cards is a competitive multiplayer party card game featuring a balanced 120-card deck, 13 strategic power cards, reaction windows (Shield, Mirror, Ghost, attack stacking), random chaos events, real-time WebSocket rooms with QR joining, and zero-latency offline bot battles.

## Runtime Note & Platform Scope

This workspace runs a full-stack **React 19 + TypeScript + Tailwind CSS + Express + WebSocket (`ws`)** web application on port `3000`. All core game systems requested in the brief are implemented directly here:

- Deterministic, host-authoritative card engine (`src/engine/gameEngine.ts`) shared identically between offline Bot Battles and live multiplayer WebSocket rooms.
- Real WebSocket multiplayer server (`server.ts`) with room codes, optional private PINs, QR code join links (`qrcode`), session-token reconnection, duplicate action prevention, and strict hidden-hand privacy.
- **Platform Limitation:** Because this is a web/Node.js runtime rather than a native Android/iOS Flutter build, native mDNS/DNS-SD zero-config LAN discovery and Android mobile-hotspot AP APIs are not available directly in browsers. Players join via the live Open Tables list, QR join URL, Room Code, or manual local Host IP/URL fallback.

## Multiplayer (Create / Join Room)

- **Default, no server needed (works in the APK):** the host's app is the game server. Guests reach it through public MQTT-over-WSS relays with end-to-end encryption (ECDH + AES-GCM). The host must keep the app open and every device needs internet.
- **Public relays have no uptime guarantee.** For production, run `npm run start` on your own server and build with `VITE_SERVER_URL=https://your-server`, or use your own broker with `VITE_RELAY_URLS=wss://your-broker` (comma-separated).
- All players need the same app version.

## Scripts

- `npm run dev` — Starts the Express + WebSocket + Vite dev server on port `3000`.
- `npm run build` — Builds the production client bundle into `dist/`.
- `npm run start` — Serves the production app and WebSocket server.
- `npm run lint` — Runs TypeScript checking (`tsc --noEmit`).
- `npm test` — Runs automated unit & full-match simulation tests (`node:test` via `tsx`).

## Game Rules Overview

- **120-card Deck** (`src/engine/deckConfig.ts`): 76 number cards (Fire/Red, Ice/Blue, Toxic/Green, Electric/Yellow), 24 basic action cards (Skip, Reverse, Draw Two, Wild, Inferno), and 20 advanced power cards.
- **13 Power Cards**: Freeze, Steal, Swap, Shield, Mirror (with reflection depth guard), Time Bomb (3-turn fuse → +4 cards), Ghost, Roulette, Magnet, Equalizer, Dictator, Tornado, and Chaos King.
- **Chaos Call**: Smash **CHAOS!** when down to 1 card. Opponents can catch you for a +2 penalty.
- **Modes**: Classic Chaos, Extreme Chaos, Speed Rush (5s turns), Team Battle (2v2/3v3/4v4), and offline Bot Battle (Easy/Medium/Hard).

## Assets & Audio

All avatar artwork, playing card icons, logo lockup, and Web Audio sound effects are original assets created for this project. Arena textures and the Chaos Crown card back were generated directly in this workspace.

## Testing

Automated tests verify deck balance, legal plays, 2-player Reverse-as-Skip, Shield/Mirror reflection loops, Time Bomb countdowns, Chaos Call/Catch, duplicate action rejection, hidden hand privacy, discard reshuffling, Team Battle victory rules, and full simulated matches across 2, 4, and 8 players. Physical multi-device LAN/hotspot testing has not been performed in this sandbox.

## Premium powers
Swap, Magnet, Equalizer, Dictator (Boss), Tornado and Chaos King stay out of the deck until unlocked. In a room, the **host's** unlock decides for everyone.

**Tester mode:** set your profile nickname to `BOBBY-BOSS`. Change it by updating `TESTER_HASH` in `src/utils/premium.ts` (value = `nameHash('NEW-NAME')`). Other players can see your nickname, so this is a convenience, not security. Keep this file and README private.

**Selling it (Android):**
1. Upload a signed AAB to Google Play Console (an internal testing track is enough to test).
2. Monetize > Products > In-app products: create `chaos_premium_powers` (one-time), set a price, activate it.
3. Install the app from the Play testing link. Purchases do not work in a sideloaded APK or on the web.

The purchase is checked on the device only. Add server-side verification if piracy becomes a concern.

## Scoreboard
Scores last for one room (or one bot session). The winner gets 1 win and 10 points for every card the others still hold.
