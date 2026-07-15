// game.js - main engine for letter garden
// handles the island world, garden, character movement, weather, day/night, fireflies
// all state persists via localStorage so your garden survives between sessions

(() => {
    'use strict';

    // -- constants --
    const TILE_SIZE = 16; // base pixel size of our world tiles
    const ISLAND_W = 40; // island width in tiles
    const ISLAND_H = 30; // island height in tiles
    const GARDEN_W = 20; // garden width in tiles
    const GARDEN_H = 15; // garden height in tiles
    const MAX_SEEDS_ON_MAP = 3; // how many seeds can be on the island at once
    const SEED_RESPAWN_TIME = 30000; // 30 seconds between seed spawns

    // -- game state --
    let state = {
        mode: 'title', // title, island, garden, walk
        player: { x: 20 * TILE_SIZE, y: 15 * TILE_SIZE, targetX: null, targetY: null, moving: false, frame: 0 },
        seeds: [], // seeds on the island map [{x, y, type, id}]
        inventory: [], // collected seeds [{type, id}]
        garden: [], // planted flowers [{type, x, y, plantedAt, note, id}]
        weather: 'clear', // clear, cloudy, rain
        timeOfDay: 0, // 0-1 representing full day cycle (0=midnight, 0.5=noon)
        fireflies: [],
        lastSeedSpawn: 0,
        camera: { x: 0, y: 0 },
        walkIndex: 0,
        walkTimer: 0,
    };

    // -- DOM refs --
    const titleScreen = document.getElementById('title-screen');
    const titleCanvas = document.getElementById('title-canvas');
    const gameScreen = document.getElementById('game-screen');
    const gameCanvas = document.getElementById('game-canvas');
    const hud = document.getElementById('hud');
    const seedCountEl = document.getElementById('seed-num');
    const timeDisplayEl = document.getElementById('time-display');
    const weatherDisplayEl = document.getElementById('weather-display');
    const seedNotification = document.getElementById('seed-notification');
    const seedTypeName = document.getElementById('seed-type-name');
    const collectSeedBtn = document.getElementById('collect-seed-btn');
    const plantModal = document.getElementById('plant-modal');
    const seedOptions = document.getElementById('seed-options');
    const noteInput = document.getElementById('note-input');
    const charCount = document.getElementById('char-count');
    const plantBtn = document.getElementById('plant-btn');
    const cancelPlantBtn = document.getElementById('cancel-plant-btn');
    const flowerModal = document.getElementById('flower-modal');
    const flowerDisplay = document.getElementById('flower-display');
    const flowerNote = document.getElementById('flower-note');
    const flowerDate = document.getElementById('flower-date');
    const flowerStage = document.getElementById('flower-stage');
    const closeFlowerBtn = document.getElementById('close-flower-btn');
    const walkOverlay = document.getElementById('walk-overlay');
    const walkNoteEl = document.getElementById('walk-note');
    const walkProgressEl = document.getElementById('walk-progress');
    const exitWalkBtn = document.getElementById('exit-walk-btn');
    const btnIsland = document.getElementById('btn-island');
    const btnGarden = document.getElementById('btn-garden');
    const btnWalk = document.getElementById('btn-walk');
    const audioToggle = document.getElementById('audio-toggle');
    const startBtn = document.getElementById('start-btn');

    let ctx, titleCtx;
    let canvasWidth, canvasHeight;
    let scale = 3; // pixel scale multiplier
    let islandMap = []; // 2D array of biome types
    let pendingSeed = null; // seed currently being picked up
    let selectedSeedForPlant = null; // which seed type is selected in plant modal
    let gardenPlantSpot = null; // where in the garden we're planting

    // -- biome types for the island terrain --
    const BIOME = {
        WATER: 0,
        BEACH: 1,
        MEADOW: 2,
        FOREST: 3,
        ROCK: 4,
    };

    // -- colors for each biome (with slight variation per tile for texture) --
    const biomeColors = {
        [BIOME.WATER]: ['#2d6a8f', '#3477a0', '#2a6080'],
        [BIOME.BEACH]: ['#e8d5a8', '#dcc89a', '#f0ddaf'],
        [BIOME.MEADOW]: ['#5a9a4a', '#4f8f40', '#65a555'],
        [BIOME.FOREST]: ['#2d5a27', '#3a6830', '#25501f'],
        [BIOME.ROCK]: ['#7a7a7a', '#6a6a6a', '#8a8a8a'],
    };

    // -- generate the island map using a simple distance-from-center approach --
    // island shape is generated procedurally with noise-like offsets for organic edges
    function generateIsland() {
        const map = [];
        const cx = ISLAND_W / 2;
        const cy = ISLAND_H / 2;

        // pre-generate some noise for organic island edges
        const edgeNoise = [];
        for (let i = 0; i < 64; i++) {
            edgeNoise.push(0.7 + Math.random() * 0.6);
        }

        for (let y = 0; y < ISLAND_H; y++) {
            map[y] = [];
            for (let x = 0; x < ISLAND_W; x++) {
                // distance from center, normalized
                const dx = (x - cx) / cx;
                const dy = (y - cy) / cy;
                const dist = Math.sqrt(dx * dx + dy * dy);

                // look up noise based on angle for organic edge shape
                const angle = Math.atan2(dy, dx);
                const noiseIdx = Math.floor(((angle + Math.PI) / (2 * Math.PI)) * 64) % 64;
                const edgeFactor = edgeNoise[noiseIdx];

                const adjustedDist = dist / edgeFactor;

                if (adjustedDist > 0.85) {
                    map[y][x] = BIOME.WATER;
                } else if (adjustedDist > 0.75) {
                    map[y][x] = BIOME.BEACH;
                } else if (adjustedDist > 0.55) {
                    map[y][x] = BIOME.MEADOW;
                } else if (adjustedDist > 0.35) {
                    // mix of forest and meadow based on position
                    map[y][x] = (Math.sin(x * 0.7) * Math.cos(y * 0.5) > -0.2) ? BIOME.FOREST : BIOME.MEADOW;
                } else {
                    // center area: rocky hill
                    map[y][x] = (adjustedDist < 0.2) ? BIOME.ROCK : BIOME.FOREST;
                }
            }
        }
        return map;
    }

    // -- render the island terrain to an offscreen canvas for fast redraw --
    let islandBuffer = null;
    function renderIslandBuffer() {
        const w = ISLAND_W * TILE_SIZE;
        const h = ISLAND_H * TILE_SIZE;
        const buf = document.createElement('canvas');
        buf.width = w;
        buf.height = h;
        const bctx = buf.getContext('2d');

        for (let y = 0; y < ISLAND_H; y++) {
            for (let x = 0; x < ISLAND_W; x++) {
                const biome = islandMap[y][x];
                const colors = biomeColors[biome];
                // pick a pseudo-random color variant for texture
                const colorIdx = (x * 7 + y * 13) % colors.length;
                bctx.fillStyle = colors[colorIdx];
                bctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);

                // add some decorative pixels for texture
                if (biome === BIOME.MEADOW && ((x + y) % 5 === 0)) {
                    // tiny flowers/grass tufts in the meadow
                    bctx.fillStyle = '#7bc058';
                    bctx.fillRect(x * TILE_SIZE + 4, y * TILE_SIZE + 2, 2, 2);
                    bctx.fillRect(x * TILE_SIZE + 10, y * TILE_SIZE + 8, 2, 2);
                }
                if (biome === BIOME.FOREST && ((x * 3 + y * 7) % 8 === 0)) {
                    // tree trunks in the forest
                    bctx.fillStyle = '#3d2b1f';
                    bctx.fillRect(x * TILE_SIZE + 6, y * TILE_SIZE + 4, 3, 8);
                    bctx.fillStyle = '#2d5a27';
                    bctx.fillRect(x * TILE_SIZE + 3, y * TILE_SIZE, 9, 6);
                }
                if (biome === BIOME.ROCK && ((x + y * 2) % 4 === 0)) {
                    // stone texture
                    bctx.fillStyle = '#5a5a5a';
                    bctx.fillRect(x * TILE_SIZE + 2, y * TILE_SIZE + 3, 5, 4);
                }
                if (biome === BIOME.BEACH && ((x * 2 + y) % 7 === 0)) {
                    // shells on the beach
                    bctx.fillStyle = '#f4f0e8';
                    bctx.fillRect(x * TILE_SIZE + 6, y * TILE_SIZE + 10, 3, 2);
                }
                if (biome === BIOME.WATER) {
                    // water sparkle animation handled in main render loop
                    if ((x + y) % 4 === 0) {
                        bctx.fillStyle = '#5aaed4';
                        bctx.fillRect(x * TILE_SIZE + 4, y * TILE_SIZE + 6, 4, 2);
                    }
                }
            }
        }
        islandBuffer = buf;
    }

    // -- render garden terrain (soft soil grid) --
    let gardenBuffer = null;
    function renderGardenBuffer() {
        const w = GARDEN_W * TILE_SIZE;
        const h = GARDEN_H * TILE_SIZE;
        const buf = document.createElement('canvas');
        buf.width = w;
        buf.height = h;
        const bctx = buf.getContext('2d');

        // background is soft dark earth
        bctx.fillStyle = '#3a2f25';
        bctx.fillRect(0, 0, w, h);

        // garden plots in a grid with paths between them
        for (let y = 0; y < GARDEN_H; y++) {
            for (let x = 0; x < GARDEN_W; x++) {
                // paths every 5 tiles
                const isPath = (x % 5 === 0) || (y % 5 === 0);
                if (isPath) {
                    bctx.fillStyle = '#4a3f35';
                    bctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
                    // pebble texture on paths
                    if ((x + y) % 3 === 0) {
                        bctx.fillStyle = '#5a5040';
                        bctx.fillRect(x * TILE_SIZE + 4, y * TILE_SIZE + 6, 3, 3);
                    }
                } else {
                    // planting soil - darker, richer
                    const shade = ((x * 3 + y * 7) % 3);
                    const soilColors = ['#3a2f25', '#352a20', '#3f3428'];
                    bctx.fillStyle = soilColors[shade];
                    bctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
                }
            }
        }

        // decorative border - a low stone wall
        bctx.fillStyle = '#5a5a5a';
        for (let x = 0; x < w; x += 8) {
            bctx.fillRect(x, 0, 7, 3);
            bctx.fillRect(x, h - 3, 7, 3);
        }
        for (let y = 0; y < h; y += 8) {
            bctx.fillRect(0, y, 3, 7);
            bctx.fillRect(w - 3, y, 3, 7);
        }

        gardenBuffer = buf;
    }

    // -- camera management --
    function updateCamera() {
        if (state.mode === 'island') {
            // follow player, clamped to world bounds
            const worldW = ISLAND_W * TILE_SIZE * scale;
            const worldH = ISLAND_H * TILE_SIZE * scale;
            state.camera.x = state.player.x * scale - canvasWidth / 2;
            state.camera.y = state.player.y * scale - canvasHeight / 2;
            state.camera.x = Math.max(0, Math.min(worldW - canvasWidth, state.camera.x));
            state.camera.y = Math.max(0, Math.min(worldH - canvasHeight, state.camera.y));
        } else if (state.mode === 'garden') {
            // center garden on screen
            const gardenPxW = GARDEN_W * TILE_SIZE * scale;
            const gardenPxH = GARDEN_H * TILE_SIZE * scale;
            state.camera.x = (gardenPxW - canvasWidth) / 2;
            state.camera.y = (gardenPxH - canvasHeight) / 2;
            state.camera.x = Math.max(0, state.camera.x);
            state.camera.y = Math.max(0, state.camera.y);
        }
    }

    // -- player movement: smooth walking toward click target --
    function updatePlayer(dt) {
        if (!state.player.moving) return;

        const dx = state.player.targetX - state.player.x;
        const dy = state.player.targetY - state.player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 2) {
            state.player.moving = false;
            state.player.x = state.player.targetX;
            state.player.y = state.player.targetY;
            return;
        }

        // move at consistent speed regardless of distance
        const speed = 80; // pixels per second
        const moveX = (dx / dist) * speed * dt;
        const moveY = (dy / dist) * speed * dt;

        state.player.x += moveX;
        state.player.y += moveY;

        // animate walk frame
        state.player.frame += dt * 6;
    }

    // -- check if player is near a seed on the island --
    function checkSeedPickup() {
        const pickupDist = TILE_SIZE * 1.5;
        for (let i = state.seeds.length - 1; i >= 0; i--) {
            const seed = state.seeds[i];
            const dx = state.player.x - seed.x;
            const dy = state.player.y - seed.y;
            if (Math.sqrt(dx * dx + dy * dy) < pickupDist) {
                // found a seed! show pickup notification
                pendingSeed = seed;
                state.seeds.splice(i, 1);
                showSeedNotification(seed);
                AudioSystem.playSeedPickup();
                return;
            }
        }
    }

    // -- seed spawning: seeds appear on walkable terrain --
    function spawnSeeds() {
        const now = Date.now();
        if (state.seeds.length >= MAX_SEEDS_ON_MAP) return;
        if (now - state.lastSeedSpawn < SEED_RESPAWN_TIME) return;

        // pick a random walkable tile
        const flowerTypes = Object.keys(PixelArt.flowers);
        let attempts = 0;
        while (attempts < 50) {
            const tx = Math.floor(Math.random() * ISLAND_W);
            const ty = Math.floor(Math.random() * ISLAND_H);
            const biome = islandMap[ty] && islandMap[ty][tx];
            if (biome === BIOME.MEADOW || biome === BIOME.FOREST || biome === BIOME.BEACH) {
                const type = flowerTypes[Math.floor(Math.random() * flowerTypes.length)];
                state.seeds.push({
                    x: tx * TILE_SIZE + TILE_SIZE / 2,
                    y: ty * TILE_SIZE + TILE_SIZE / 2,
                    type: type,
                    id: Date.now() + Math.random(),
                });
                state.lastSeedSpawn = now;
                break;
            }
            attempts++;
        }
    }

    // -- weather system: changes every few minutes --
    let weatherTimer = 0;
    function updateWeather(dt) {
        weatherTimer += dt;
        // change weather every 2-5 minutes (accelerated for gameplay)
        if (weatherTimer > 120 + Math.random() * 180) {
            weatherTimer = 0;
            const roll = Math.random();
            if (roll < 0.5) state.weather = 'clear';
            else if (roll < 0.8) state.weather = 'cloudy';
            else state.weather = 'rain';

            AudioSystem.setRaining(state.weather === 'rain');
        }
        weatherDisplayEl.textContent = state.weather === 'clear' ? 'sunny' : state.weather === 'cloudy' ? 'cloudy' : 'raining';
    }

    // -- day/night cycle: cosmetic, runs on a compressed real-time schedule --
    // one full cycle = 10 minutes real time for visible changes
    function updateTimeOfDay(dt) {
        state.timeOfDay += dt / 600; // 600 seconds = 10 min full cycle
        if (state.timeOfDay > 1) state.timeOfDay -= 1;

        // display friendly time
        const hour = Math.floor(state.timeOfDay * 24);
        const ampm = hour >= 12 ? 'pm' : 'am';
        const displayHour = hour % 12 || 12;
        timeDisplayEl.textContent = `${displayHour}${ampm}`;
    }

    // -- get sky color based on time of day --
    function getSkyColor() {
        const t = state.timeOfDay;
        // night: 0.0-0.2 and 0.8-1.0
        // dawn: 0.2-0.3
        // day: 0.3-0.7
        // dusk: 0.7-0.8
        if (t < 0.2 || t > 0.85) return { r: 26, g: 26, b: 46 }; // night
        if (t < 0.3) {
            // dawn transition
            const p = (t - 0.2) / 0.1;
            return lerpColor({ r: 26, g: 26, b: 46 }, { r: 212, g: 118, b: 106 }, p);
        }
        if (t < 0.35) {
            const p = (t - 0.3) / 0.05;
            return lerpColor({ r: 212, g: 118, b: 106 }, { r: 135, g: 206, b: 235 }, p);
        }
        if (t < 0.7) return { r: 135, g: 206, b: 235 }; // day
        if (t < 0.8) {
            const p = (t - 0.7) / 0.1;
            return lerpColor({ r: 135, g: 206, b: 235 }, { r: 212, g: 118, b: 106 }, p);
        }
        // dusk to night
        const p = (t - 0.8) / 0.05;
        return lerpColor({ r: 212, g: 118, b: 106 }, { r: 26, g: 26, b: 46 }, Math.min(1, p));
    }

    function lerpColor(a, b, t) {
        return {
            r: Math.round(a.r + (b.r - a.r) * t),
            g: Math.round(a.g + (b.g - a.g) * t),
            b: Math.round(a.b + (b.b - a.b) * t),
        };
    }

    function isNight() {
        return state.timeOfDay < 0.2 || state.timeOfDay > 0.8;
    }

    // -- fireflies: appear at night, drift lazily --
    function updateFireflies(dt) {
        if (!isNight()) {
            state.fireflies = [];
            return;
        }

        // spawn fireflies if we don't have enough
        while (state.fireflies.length < 15) {
            const worldW = (state.mode === 'island' ? ISLAND_W : GARDEN_W) * TILE_SIZE;
            const worldH = (state.mode === 'island' ? ISLAND_H : GARDEN_H) * TILE_SIZE;
            state.fireflies.push({
                x: Math.random() * worldW,
                y: Math.random() * worldH,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                phase: Math.random() * Math.PI * 2,
                brightness: 0,
            });
        }

        // update positions and glow
        state.fireflies.forEach(f => {
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            f.phase += dt * 2;
            f.brightness = 0.3 + Math.sin(f.phase) * 0.7;

            // gentle random direction changes
            if (Math.random() < dt * 0.5) {
                f.vx += (Math.random() - 0.5) * 5;
                f.vy += (Math.random() - 0.5) * 5;
                f.vx = Math.max(-15, Math.min(15, f.vx));
                f.vy = Math.max(-15, Math.min(15, f.vy));
            }
        });
    }

    // -- rain particles --
    let raindrops = [];
    function updateRain(dt) {
        if (state.weather !== 'rain') {
            raindrops = [];
            return;
        }

        // spawn new raindrops
        for (let i = 0; i < 3; i++) {
            raindrops.push({
                x: Math.random() * canvasWidth,
                y: -10,
                speed: 200 + Math.random() * 100,
                length: 4 + Math.random() * 4,
            });
        }

        // update existing
        for (let i = raindrops.length - 1; i >= 0; i--) {
            raindrops[i].y += raindrops[i].speed * dt;
            if (raindrops[i].y > canvasHeight) {
                raindrops.splice(i, 1);
            }
        }
    }

    // -- main render loop --
    function render() {
        if (state.mode === 'title') return;

        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        // draw sky
        const sky = getSkyColor();
        ctx.fillStyle = `rgb(${sky.r}, ${sky.g}, ${sky.b})`;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // apply darkness overlay for night
        if (isNight()) {
            ctx.fillStyle = 'rgba(10, 10, 30, 0.3)';
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        }

        // cloud overlay
        if (state.weather === 'cloudy' || state.weather === 'rain') {
            ctx.fillStyle = 'rgba(80, 80, 100, 0.2)';
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        }

        ctx.save();
        ctx.scale(scale, scale);
        ctx.translate(-state.camera.x / scale, -state.camera.y / scale);

        if (state.mode === 'island') {
            renderIsland();
        } else if (state.mode === 'garden' || state.mode === 'walk') {
            renderGarden();
        }

        ctx.restore();

        // rain on top of everything (screen space)
        renderRain();

        // fireflies in screen space with glow
        renderFireflies();
    }

    function renderIsland() {
        // blit the pre-rendered terrain
        if (islandBuffer) {
            ctx.drawImage(islandBuffer, 0, 0);
        }

        // render seeds with glow effect
        const now = Date.now();
        state.seeds.forEach(seed => {
            const glow = 0.5 + Math.sin(now * 0.003 + seed.id) * 0.5;
            ctx.globalAlpha = 0.3 + glow * 0.4;
            // draw glow circle
            ctx.fillStyle = '#fff8d0';
            ctx.beginPath();
            ctx.arc(seed.x, seed.y, 6 + glow * 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            // draw seed sprite
            PixelArt.renderSprite(ctx, PixelArt.seedSprite, seed.x - 2.5, seed.y - 2.5, 1);
        });

        // render player character
        const charSprite = state.player.moving && Math.floor(state.player.frame) % 2 === 0
            ? PixelArt.character.walk
            : PixelArt.character.idle;
        PixelArt.renderSprite(ctx, charSprite, state.player.x - 4, state.player.y - 10, 1);
    }

    function renderGarden() {
        if (gardenBuffer) {
            ctx.drawImage(gardenBuffer, 0, 0);
        }

        // render planted flowers at their current growth stage
        state.garden.forEach(flower => {
            const flowerDef = PixelArt.flowers[flower.type];
            if (!flowerDef) return;

            const stage = PixelArt.getGrowthStage(flower.plantedAt, state.weather === 'rain');
            const sprite = flowerDef.stages[stage];
            if (sprite) {
                PixelArt.renderSprite(ctx, sprite, flower.x - 4, flower.y - 8, 1);
            }

            // tiny sparkle on fully bloomed flowers
            if (stage === 3) {
                const sparkle = Math.sin(Date.now() * 0.002 + flower.id) * 0.5 + 0.5;
                ctx.globalAlpha = sparkle * 0.4;
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(flower.x - 1, flower.y - 9, 1, 1);
                ctx.globalAlpha = 1;
            }
        });
    }

    function renderRain() {
        if (state.weather !== 'rain') return;
        ctx.strokeStyle = 'rgba(180, 200, 220, 0.4)';
        ctx.lineWidth = 1;
        raindrops.forEach(drop => {
            ctx.beginPath();
            ctx.moveTo(drop.x, drop.y);
            ctx.lineTo(drop.x - 1, drop.y + drop.length);
            ctx.stroke();
        });
    }

    function renderFireflies() {
        if (!isNight()) return;
        state.fireflies.forEach(f => {
            // transform firefly world coords to screen coords
            const sx = f.x * scale - state.camera.x;
            const sy = f.y * scale - state.camera.y;
            if (sx < -10 || sx > canvasWidth + 10 || sy < -10 || sy > canvasHeight + 10) return;

            const alpha = Math.max(0, f.brightness);
            // outer glow
            ctx.globalAlpha = alpha * 0.3;
            ctx.fillStyle = '#ffe87a';
            ctx.beginPath();
            ctx.arc(sx, sy, 4, 0, Math.PI * 2);
            ctx.fill();
            // core
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#fffad4';
            ctx.beginPath();
            ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        });
    }

    // -- title screen animation: slow-moving dots --
    let titleAnimFrame;
    function renderTitle() {
        if (state.mode !== 'title') return;

        const tctx = titleCtx;
        const w = titleCanvas.width;
        const h = titleCanvas.height;
        tctx.clearRect(0, 0, w, h);

        // gentle floating particles
        const now = Date.now() * 0.001;
        for (let i = 0; i < 30; i++) {
            const x = (Math.sin(now * 0.2 + i * 1.3) * 0.5 + 0.5) * w;
            const y = (Math.cos(now * 0.15 + i * 0.9) * 0.5 + 0.5) * h;
            const alpha = 0.1 + Math.sin(now + i) * 0.08;
            tctx.fillStyle = `rgba(244, 232, 209, ${alpha})`;
            tctx.beginPath();
            tctx.arc(x, y, 2, 0, Math.PI * 2);
            tctx.fill();
        }

        titleAnimFrame = requestAnimationFrame(renderTitle);
    }

    // -- game loop --
    let lastTime = 0;
    function gameLoop(timestamp) {
        const dt = Math.min((timestamp - lastTime) / 1000, 0.1); // cap delta to avoid jumps
        lastTime = timestamp;

        if (state.mode === 'island') {
            updatePlayer(dt);
            checkSeedPickup();
            spawnSeeds();
        }

        if (state.mode === 'walk') {
            updateWalk(dt);
        }

        updateWeather(dt);
        updateTimeOfDay(dt);
        updateFireflies(dt);
        updateRain(dt);
        updateCamera();

        render();
        requestAnimationFrame(gameLoop);
    }

    // -- garden walk mode: camera pans through each planted flower --
    function updateWalk(dt) {
        if (state.garden.length === 0) return;

        state.walkTimer += dt;

        // spend 4 seconds on each flower
        if (state.walkTimer > 4) {
            state.walkTimer = 0;
            state.walkIndex = (state.walkIndex + 1) % state.garden.length;
            showWalkNote();
        }

        // smoothly move camera toward current flower
        const flower = state.garden[state.walkIndex];
        if (flower) {
            const targetCamX = flower.x * scale - canvasWidth / 2;
            const targetCamY = flower.y * scale - canvasHeight / 2;
            state.camera.x += (targetCamX - state.camera.x) * dt * 2;
            state.camera.y += (targetCamY - state.camera.y) * dt * 2;
        }
    }

    function showWalkNote() {
        if (state.garden.length === 0) return;
        const flower = state.garden[state.walkIndex];
        const flowerDef = PixelArt.flowers[flower.type];
        walkNoteEl.textContent = flower.note || '(no note)';
        walkProgressEl.textContent = `${state.walkIndex + 1} / ${state.garden.length} - ${flowerDef ? flowerDef.name : flower.type}`;
    }

    // -- input handling --
    function handleCanvasClick(e) {
        if (state.mode === 'island') {
            // move player to clicked position (converted from screen to world coords)
            const rect = gameCanvas.getBoundingClientRect();
            const clickX = (e.clientX - rect.left) / rect.width * canvasWidth;
            const clickY = (e.clientY - rect.top) / rect.height * canvasHeight;

            const worldX = (clickX + state.camera.x) / scale;
            const worldY = (clickY + state.camera.y) / scale;

            // check if the target tile is walkable
            const tileX = Math.floor(worldX / TILE_SIZE);
            const tileY = Math.floor(worldY / TILE_SIZE);
            if (tileX >= 0 && tileX < ISLAND_W && tileY >= 0 && tileY < ISLAND_H) {
                const biome = islandMap[tileY][tileX];
                if (biome !== BIOME.WATER) {
                    state.player.targetX = worldX;
                    state.player.targetY = worldY;
                    state.player.moving = true;
                }
            }
        } else if (state.mode === 'garden') {
            // check if clicked on a flower, or handle planting
            const rect = gameCanvas.getBoundingClientRect();
            const clickX = (e.clientX - rect.left) / rect.width * canvasWidth;
            const clickY = (e.clientY - rect.top) / rect.height * canvasHeight;
            const worldX = (clickX + state.camera.x) / scale;
            const worldY = (clickY + state.camera.y) / scale;

            // check if we clicked on an existing flower
            for (const flower of state.garden) {
                const dx = worldX - flower.x;
                const dy = worldY - flower.y;
                if (Math.sqrt(dx * dx + dy * dy) < TILE_SIZE) {
                    showFlowerDetail(flower);
                    return;
                }
            }

            // if we have seeds, allow planting
            if (state.inventory.length > 0) {
                // check the spot is valid (not on a path, not too close to another flower)
                const tileX = Math.floor(worldX / TILE_SIZE);
                const tileY = Math.floor(worldY / TILE_SIZE);
                if (tileX > 0 && tileX < GARDEN_W - 1 && tileY > 0 && tileY < GARDEN_H - 1) {
                    const isPath = (tileX % 5 === 0) || (tileY % 5 === 0);
                    if (!isPath) {
                        // check distance from other flowers
                        const tooClose = state.garden.some(f => {
                            const d = Math.sqrt((worldX - f.x) ** 2 + (worldY - f.y) ** 2);
                            return d < TILE_SIZE * 1.5;
                        });
                        if (!tooClose) {
                            gardenPlantSpot = { x: worldX, y: worldY };
                            showPlantModal();
                        }
                    }
                }
            }
        }
    }

    // -- UI: seed notification --
    function showSeedNotification(seed) {
        const flowerDef = PixelArt.flowers[seed.type];
        seedTypeName.textContent = flowerDef ? flowerDef.name : seed.type;
        seedNotification.classList.remove('hidden');
    }

    collectSeedBtn.addEventListener('click', () => {
        if (pendingSeed) {
            state.inventory.push({ type: pendingSeed.type, id: pendingSeed.id });
            pendingSeed = null;
            updateSeedCount();
        }
        seedNotification.classList.add('hidden');
    });

    // -- UI: plant modal --
    function showPlantModal() {
        plantModal.classList.remove('hidden');
        noteInput.value = '';
        charCount.textContent = '0';
        selectedSeedForPlant = null;

        // populate seed options from inventory
        seedOptions.innerHTML = '';
        const uniqueTypes = [...new Set(state.inventory.map(s => s.type))];
        uniqueTypes.forEach(type => {
            const flowerDef = PixelArt.flowers[type];
            if (!flowerDef) return;
            const count = state.inventory.filter(s => s.type === type).length;

            const option = document.createElement('div');
            option.className = 'seed-option';
            option.title = `${flowerDef.name} (${count})`;

            // render a tiny preview of the bloom stage
            const preview = PixelArt.spriteToCanvas(flowerDef.stages[3], 4);
            preview.style.width = '32px';
            preview.style.height = '32px';
            option.appendChild(preview);

            option.addEventListener('click', () => {
                document.querySelectorAll('.seed-option').forEach(el => el.classList.remove('selected'));
                option.classList.add('selected');
                selectedSeedForPlant = type;
            });

            seedOptions.appendChild(option);
        });

        // auto-select first if only one type
        if (uniqueTypes.length === 1) {
            selectedSeedForPlant = uniqueTypes[0];
            seedOptions.firstChild?.classList.add('selected');
        }
    }

    noteInput.addEventListener('input', () => {
        charCount.textContent = noteInput.value.length;
    });

    plantBtn.addEventListener('click', () => {
        if (!selectedSeedForPlant || !gardenPlantSpot) return;
        if (!noteInput.value.trim()) {
            noteInput.placeholder = 'write something, even just a word...';
            noteInput.focus();
            return;
        }

        // remove the used seed from inventory
        const seedIdx = state.inventory.findIndex(s => s.type === selectedSeedForPlant);
        if (seedIdx >= 0) {
            state.inventory.splice(seedIdx, 1);
        }

        // plant the flower!
        state.garden.push({
            type: selectedSeedForPlant,
            x: gardenPlantSpot.x,
            y: gardenPlantSpot.y,
            plantedAt: Date.now(),
            note: noteInput.value.trim(),
            id: Date.now() + Math.random(),
        });

        AudioSystem.playPlant();
        updateSeedCount();
        saveState();

        plantModal.classList.add('hidden');
        selectedSeedForPlant = null;
        gardenPlantSpot = null;
    });

    cancelPlantBtn.addEventListener('click', () => {
        plantModal.classList.add('hidden');
        gardenPlantSpot = null;
    });

    // -- UI: flower detail --
    function showFlowerDetail(flower) {
        const flowerDef = PixelArt.flowers[flower.type];
        if (!flowerDef) return;

        const stage = PixelArt.getGrowthStage(flower.plantedAt, state.weather === 'rain');
        const sprite = flowerDef.stages[stage];

        // render flower preview
        flowerDisplay.innerHTML = '';
        const preview = PixelArt.spriteToCanvas(sprite, 6);
        preview.style.width = `${sprite[0].length * 6}px`;
        preview.style.height = `${sprite.length * 6}px`;
        flowerDisplay.appendChild(preview);

        flowerNote.textContent = flower.note;

        const planted = new Date(flower.plantedAt);
        flowerDate.textContent = `planted ${planted.toLocaleDateString()} at ${planted.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        flowerStage.textContent = `${flowerDef.name} - ${PixelArt.getStageName(stage)}`;

        flowerModal.classList.remove('hidden');
    }

    closeFlowerBtn.addEventListener('click', () => {
        flowerModal.classList.add('hidden');
    });

    // -- navigation between views --
    btnIsland.addEventListener('click', () => switchMode('island'));
    btnGarden.addEventListener('click', () => switchMode('garden'));
    btnWalk.addEventListener('click', () => {
        if (state.garden.length === 0) return; // nothing to walk through
        switchMode('walk');
    });

    function switchMode(mode) {
        state.mode = mode;
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

        if (mode === 'island') {
            btnIsland.classList.add('active');
            walkOverlay.classList.add('hidden');
        } else if (mode === 'garden') {
            btnGarden.classList.add('active');
            walkOverlay.classList.add('hidden');
        } else if (mode === 'walk') {
            btnWalk.classList.add('active');
            state.walkIndex = 0;
            state.walkTimer = 0;
            walkOverlay.classList.remove('hidden');
            showWalkNote();
        }
    }

    exitWalkBtn.addEventListener('click', () => switchMode('garden'));

    // -- audio toggle --
    audioToggle.addEventListener('click', () => {
        AudioSystem.init();
        const muted = AudioSystem.toggleMute();
        audioToggle.textContent = muted ? 'sound off' : 'sound on';
    });

    // -- HUD update --
    function updateSeedCount() {
        seedCountEl.textContent = state.inventory.length;
    }

    // -- localStorage persistence --
    function saveState() {
        const data = {
            inventory: state.inventory,
            garden: state.garden,
            player: { x: state.player.x, y: state.player.y },
            timeOfDay: state.timeOfDay,
        };
        localStorage.setItem('letterGarden', JSON.stringify(data));
    }

    function loadState() {
        const raw = localStorage.getItem('letterGarden');
        if (!raw) return;
        try {
            const data = JSON.parse(raw);
            if (data.inventory) state.inventory = data.inventory;
            if (data.garden) state.garden = data.garden;
            if (data.player) {
                state.player.x = data.player.x;
                state.player.y = data.player.y;
            }
            if (data.timeOfDay !== undefined) state.timeOfDay = data.timeOfDay;
            updateSeedCount();
        } catch (e) {
            console.warn('failed to load save data:', e);
        }
    }

    // auto-save every 10 seconds
    setInterval(saveState, 10000);

    // -- canvas resize handler --
    function resize() {
        const dpr = window.devicePixelRatio || 1;

        if (state.mode === 'title') {
            titleCanvas.width = window.innerWidth * dpr;
            titleCanvas.height = window.innerHeight * dpr;
            titleCtx = titleCanvas.getContext('2d');
            titleCtx.scale(dpr, dpr);
        }

        gameCanvas.width = window.innerWidth * dpr;
        gameCanvas.height = window.innerHeight * dpr;
        canvasWidth = gameCanvas.width;
        canvasHeight = gameCanvas.height;
        ctx = gameCanvas.getContext('2d');
        ctx.imageSmoothingEnabled = false; // keep those pixels crisp

        // adjust scale based on screen size so game is playable on mobile
        const smallerDim = Math.min(window.innerWidth, window.innerHeight);
        scale = Math.max(2, Math.floor(smallerDim / (ISLAND_W * TILE_SIZE / 2)));
        if (scale > 5) scale = 5;
    }

    // -- start the game from title screen --
    let gameStarted = false;
    function startGame() {
        if (gameStarted) return; // prevent double-firing
        gameStarted = true;

        AudioSystem.init();
        AudioSystem.startAmbient();

        titleScreen.classList.add('fading');
        cancelAnimationFrame(titleAnimFrame);

        setTimeout(() => {
            titleScreen.classList.add('hidden');
            gameScreen.classList.remove('hidden');
            state.mode = 'island';
            resize();
            loadState();
            updateSeedCount();
            lastTime = performance.now();
            requestAnimationFrame(gameLoop);
        }, 1500);
    }

    startBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        startGame();
    });

    titleScreen.addEventListener('click', () => {
        startGame();
    });

    // -- canvas click for movement/interaction --
    gameCanvas.addEventListener('click', handleCanvasClick);

    // touch support for mobile
    gameCanvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        const touch = e.changedTouches[0];
        handleCanvasClick({ clientX: touch.clientX, clientY: touch.clientY });
    });

    // -- initialization --
    function init() {
        resize();
        window.addEventListener('resize', resize);

        // generate the island terrain
        islandMap = generateIsland();
        renderIslandBuffer();
        renderGardenBuffer();

        // set up title screen
        titleCtx = titleCanvas.getContext('2d');
        renderTitle();

        // position player in a meadow area if fresh start
        if (!localStorage.getItem('letterGarden')) {
            // find a meadow tile to spawn on
            for (let y = 10; y < 20; y++) {
                for (let x = 10; x < 30; x++) {
                    if (islandMap[y][x] === BIOME.MEADOW) {
                        state.player.x = x * TILE_SIZE + TILE_SIZE / 2;
                        state.player.y = y * TILE_SIZE + TILE_SIZE / 2;
                        break;
                    }
                }
            }
        }

        // spawn initial seeds on the island
        for (let i = 0; i < MAX_SEEDS_ON_MAP; i++) {
            state.lastSeedSpawn = 0;
            spawnSeeds();
            state.lastSeedSpawn = 0; // reset so all 3 spawn immediately
        }

        // start title music
        AudioSystem.init();
        AudioSystem.startTitleMusic();
    }

    init();
})();
