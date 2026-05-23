// Retro Chiptune Sound Synthesizer using Web Audio API
let audioCtx = null;
let musicInterval = null;
let currentStep = 0;
let isMuted = false;
let playSfxOnly = false;
let masterVolume = 0.25;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function noteToFreq(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
}

function playEatSound() {
    if (isMuted) return;
    initAudio();
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'sine';
        const now = audioCtx.currentTime;
        
        // Quick 8-bit jump
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.setValueAtTime(300, now + 0.05);
        osc.frequency.setValueAtTime(600, now + 0.1);
        
        gain.gain.setValueAtTime(masterVolume * 0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        
        osc.start(now);
        osc.stop(now + 0.16);
    } catch (e) {
        console.error("Audio error:", e);
    }
}

function playDeathSound() {
    if (isMuted) return;
    initAudio();
    try {
        const osc = audioCtx.createOscillator();
        const noiseGain = audioCtx.createGain();
        
        osc.connect(noiseGain);
        noiseGain.connect(audioCtx.destination);
        
        osc.type = 'sawtooth';
        const now = audioCtx.currentTime;
        
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(40, now + 0.5);
        
        noiseGain.gain.setValueAtTime(masterVolume, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        
        osc.start(now);
        osc.stop(now + 0.5);
    } catch (e) {
        console.error("Audio error:", e);
    }
}

function playMoveTick() {
    if (isMuted) return;
    initAudio();
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'triangle';
        const now = audioCtx.currentTime;
        
        osc.frequency.setValueAtTime(80, now);
        gain.gain.setValueAtTime(masterVolume * 0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.02);
        
        osc.start(now);
        osc.stop(now + 0.02);
    } catch (e) {}
}

// HTML5 Audio for the background song
const songAudio = new Audio('song.mp3');
songAudio.loop = true;

function startMusic() {
    initAudio();
    if (isMuted || playSfxOnly) return;
    songAudio.play().catch(err => console.log("Audio playback deferred:", err));
}

function stopMusic() {
    songAudio.pause();
    songAudio.currentTime = 0;
}

function setAudioMode(mode) {
    if (mode === "mute") {
        isMuted = true;
        playSfxOnly = false;
        stopMusic();
    } else if (mode === "sfx") {
        isMuted = false;
        playSfxOnly = true;
        stopMusic();
    } else if (mode === "all") {
        isMuted = false;
        playSfxOnly = false;
        const scoreVal = parseInt(document.getElementById("current-score")?.textContent || "0", 10);
        const hasActiveGame = document.getElementById("game-container")?.classList.contains("active-game");
        if (hasActiveGame && scoreVal >= 1) {
            startMusic();
        }
    }
}

// Export functions to global scope
window.initAudio = initAudio;
window.playEatSound = playEatSound;
window.playDeathSound = playDeathSound;
window.playMoveTick = playMoveTick;
window.startMusic = startMusic;
window.stopMusic = stopMusic;
window.setAudioMode = setAudioMode;
