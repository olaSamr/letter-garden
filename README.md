# Letter Garden

A peaceful pixel art journaling game. Explore a tiny island, find seeds, plant memories, and watch them grow.

## How to Play

1. **Open `index.html`** in any modern browser (no build step, no server needed)
2. **Explore the island** — click/tap anywhere to move your character around the island
3. **Find seeds** — glowing dots appear on the island. Walk near them to pick them up
4. **Switch to your garden** — click the "garden" button at the bottom
5. **Plant a memory** — click an empty spot in the garden, choose a seed, write a note
6. **Watch them grow** — flowers progress through stages based on real time:
   - Day 0: tiny sprout
   - Day 1-2: small plant
   - Day 3-5: budding
   - Day 7+: full bloom
7. **Read old notes** — click any flower in the garden to see what you wrote
8. **Garden walk** — click "walk" to have the camera slowly pan through your garden, showing each flower and its note

## Features

- **8 flower types**: Rose, Sunflower, Tulip, Lavender, Daisy, Bluebell, Marigold, Forget-me-not
- **Island biomes**: Beach, meadow, forest edge, rocky hill — all procedurally generated
- **Weather**: Sun, clouds, and rain (rain makes flowers grow faster!)
- **Day/night cycle**: The sky shifts color over a 10-minute real-time cycle
- **Fireflies**: Appear at night, drifting lazily through your world
- **Ambient sound**: Procedural birds, wind, and rain via Web Audio API — no audio files
- **Persistent**: Everything saves to localStorage — your garden survives between sessions
- **Mobile friendly**: Touch support, responsive scaling

## Tech

- Pure HTML/CSS/JS with Canvas rendering
- No dependencies, no build step, no framework
- Pixel art defined as color grids in `pixelart.js`
- Procedural audio in `audio.js` (Web Audio API oscillators and noise buffers)
- Island terrain generated with distance fields and angular noise
- All state in `localStorage`

## Files

```
index.html    — page structure and UI
styles.css    — visual styling (dark, muted, cozy)
pixelart.js   — sprite definitions for flowers, character, seeds
audio.js      — procedural ambient sound system
game.js       — main engine: world gen, rendering, input, game loop
```

## Design Philosophy

This is meant to feel like a quiet ritual. Open it in the morning, plant a thought, close it. Come back tomorrow and see it growing. The pixel art is intentionally simple — charming, not demanding. The ambient sound is generated, not sampled, so it never loops awkwardly.
