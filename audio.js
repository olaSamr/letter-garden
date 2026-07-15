// audio.js - ambient sound system for letter garden
// uses Web Audio API to generate procedural nature sounds
// no external audio files needed - everything synthesized from oscillators and noise

const AudioSystem = (() => {
    let ctx = null;
    let masterGain = null;
    let isPlaying = false;
    let isMuted = false;

    // active sound nodes we need to track for cleanup
    let activeSources = [];
    let intervals = [];

    // -- initialize audio context (must be called after user interaction) --
    function init() {
        if (ctx) return;
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.3; // keep it gentle - this is a peaceful game
        masterGain.connect(ctx.destination);
    }

    // -- create white noise buffer for wind/rain textures --
    function createNoiseBuffer(duration = 2) {
        const bufferSize = ctx.sampleRate * duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    // -- gentle wind: filtered noise that rises and falls --
    function startWind() {
        const noiseBuffer = createNoiseBuffer(3);
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        noise.loop = true;

        // bandpass filter gives it that "whooshing" quality
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 400;
        filter.Q.value = 0.5;

        const windGain = ctx.createGain();
        windGain.gain.value = 0.06;

        noise.connect(filter);
        filter.connect(windGain);
        windGain.connect(masterGain);
        noise.start();

        // slowly modulate the filter frequency for natural variation
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.1; // very slow wobble
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 200;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        activeSources.push(noise, lfo);
        return { noise, filter, windGain, lfo };
    }

    // -- bird chirps: short sine sweeps at random intervals --
    function chirp() {
        if (!ctx || isMuted) return;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        // randomize pitch for variety - different bird each time
        const baseFreq = 1200 + Math.random() * 1800;
        osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(
            baseFreq * (0.7 + Math.random() * 0.8),
            ctx.currentTime + 0.08 + Math.random() * 0.05
        );

        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.15);

        // sometimes do a double-chirp
        if (Math.random() > 0.5) {
            setTimeout(() => {
                if (!ctx || isMuted) return;
                const osc2 = ctx.createOscillator();
                const gain2 = ctx.createGain();
                const freq2 = baseFreq * 1.2;
                osc2.frequency.setValueAtTime(freq2, ctx.currentTime);
                osc2.frequency.exponentialRampToValueAtTime(
                    freq2 * 0.8,
                    ctx.currentTime + 0.06
                );
                gain2.gain.setValueAtTime(0, ctx.currentTime);
                gain2.gain.linearRampToValueAtTime(0.03, ctx.currentTime + 0.01);
                gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
                osc2.connect(gain2);
                gain2.connect(masterGain);
                osc2.start(ctx.currentTime);
                osc2.stop(ctx.currentTime + 0.12);
            }, 80 + Math.random() * 40);
        }
    }

    function startBirds() {
        // birds chirp at random intervals, more during day
        function scheduleBird() {
            chirp();
            const nextDelay = 2000 + Math.random() * 8000;
            const id = setTimeout(scheduleBird, nextDelay);
            intervals.push(id);
        }
        scheduleBird();
    }

    // -- rain: many small noise bursts layered together --
    function startRain() {
        const noiseBuffer = createNoiseBuffer(2);
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        noise.loop = true;

        // highpass filter for that pitter-patter quality
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 2000;
        filter.Q.value = 0.3;

        const rainGain = ctx.createGain();
        rainGain.gain.value = 0.08;

        noise.connect(filter);
        filter.connect(rainGain);
        rainGain.connect(masterGain);
        noise.start();

        activeSources.push(noise);
        return { noise, rainGain };
    }

    function stopRain(rainNodes) {
        if (rainNodes && rainNodes.noise) {
            rainNodes.rainGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
            setTimeout(() => {
                try { rainNodes.noise.stop(); } catch(e) {}
            }, 1200);
        }
    }

    // -- title screen music: gentle ambient pad --
    function startTitleMusic() {
        if (!ctx) return;

        // soft chord: C major with added 9th for dreaminess
        const notes = [261.63, 329.63, 392.0, 293.66]; // C4, E4, G4, D4
        const oscillators = [];

        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = freq;

            const gain = ctx.createGain();
            // stagger the entries slightly for a pad-like swell
            gain.gain.setValueAtTime(0, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.025, ctx.currentTime + 1 + i * 0.5);

            // very slow vibrato for warmth
            const vibrato = ctx.createOscillator();
            vibrato.frequency.value = 0.3 + Math.random() * 0.2;
            const vibratoGain = ctx.createGain();
            vibratoGain.gain.value = 2;
            vibrato.connect(vibratoGain);
            vibratoGain.connect(osc.frequency);
            vibrato.start();

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start();

            oscillators.push(osc, vibrato);
            activeSources.push(osc, vibrato);
        });

        return oscillators;
    }

    // -- soft chime when you pick up a seed --
    function playSeedPickup() {
        if (!ctx || isMuted) return;

        const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = freq;

            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.08);
            gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + i * 0.08 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.4);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(ctx.currentTime + i * 0.08);
            osc.stop(ctx.currentTime + i * 0.08 + 0.5);
        });
    }

    // -- gentle tone when planting --
    function playPlant() {
        if (!ctx || isMuted) return;

        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.5);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.7);
    }

    // -- start ambient sounds for gameplay --
    let rainNodes = null;

    function startAmbient() {
        if (isPlaying) return;
        isPlaying = true;
        startWind();
        startBirds();
    }

    function setRaining(raining) {
        if (!ctx) return;
        if (raining && !rainNodes) {
            rainNodes = startRain();
        } else if (!raining && rainNodes) {
            stopRain(rainNodes);
            rainNodes = null;
        }
    }

    // -- mute/unmute --
    function toggleMute() {
        isMuted = !isMuted;
        if (masterGain) {
            masterGain.gain.linearRampToValueAtTime(
                isMuted ? 0 : 0.3,
                ctx.currentTime + 0.3
            );
        }
        return isMuted;
    }

    // -- cleanup --
    function stopAll() {
        activeSources.forEach(src => {
            try { src.stop(); } catch(e) {}
        });
        activeSources = [];
        intervals.forEach(id => clearTimeout(id));
        intervals = [];
        isPlaying = false;
        rainNodes = null;
    }

    return {
        init,
        startTitleMusic,
        startAmbient,
        setRaining,
        playSeedPickup,
        playPlant,
        toggleMute,
        stopAll,
        get isMuted() { return isMuted; },
    };
})();
