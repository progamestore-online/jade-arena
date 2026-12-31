# Jade Arena / 玉境战场
Original mobile-first 3D team arena prototype. Choose one of five distinct original heroes for a 5v5 bot match. Push three lanes, escort minion waves, attack towers, level up and destroy the opposing crystal. Tap Attack for one strike or hold it to keep striking and close short gaps. Use the three skill buttons; joystick moves on mobile. Keyboard: WASD/arrows, hold Space to attack, 1–3 skills. Spend earned gold on a stat upgrade. No real-money payments or messaging.
 
## Development
Node 22+; `pnpm install`, `pnpm dev`, `pnpm build`, `pnpm test`. PGS GameShell, GameTopbar and optional sign-in are integrated. This is a playable single-device bot-match implementation, not online multiplayer. Future: authenticated authoritative multiplayer and reconnect, matchmaking, improved hero models, map polish and performance.

## Character art
The five hero models and animations are from [KayKit Adventurers 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/tree/672074b73ba276876a19e8816ecdc5241817ab47) by Kay Lousberg, under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The local GLBs keep the clips used in combat and discard the other animation data. See [the pack license](web/public/heroes/LICENSE.txt).
