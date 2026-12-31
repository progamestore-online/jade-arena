# Jade Arena

Original mobile-first 3D arena game on ProGameStore.
- Subdomain: `jade-arena.progamestore.online`
- Dev: `pnpm install && pnpm dev`
- Build: `pnpm build`; tests: `pnpm test`
- Deploy: normal PGS scoped Worker release (not Pages).

Read https://progamestore.online/skills.md before changing the game. Maintain the SDK shell, topbar, optional sign-in, mobile safe areas and touch controls.

## Architecture
- `web/src/App.tsx`: PGS React GameShell, GameTopbar, GameAuth.
- `web/src/arena.js`: original simulation, five heroes, 5v5 bots, three lanes, towers, minions, skills, gold and victory.
- `web/src/heroes.js`: local CC0 KayKit models and animation playback.
- `web/src/client.js`: Three.js rendering and responsive pointer/keyboard controls.
- `web/test/arena.test.js`: simulation regression tests.
- `src/worker.ts`: static SPA Worker; template RoomDO is retained but room routes disabled until a real authoritative multiplayer protocol is implemented.

This release is solo practice only. Do not claim online multiplayer or use the template's unvalidated message relay. Keep original game assets, no copyrighted franchise assets or music, no real-money payments.
