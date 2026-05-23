// Game Constants
const GRID_SIZE = 15;
const WIDTH = 1005;
const HEIGHT = 510;
const COLS = WIDTH / GRID_SIZE; // 67
const ROWS = HEIGHT / GRID_SIZE; // 34

// DOM Elements
const container = document.getElementById("game-container");
const snakeHeadEl = document.getElementById("snake-head");
const appleEl = document.getElementById("apple");
const scoreEl = document.getElementById("current-score");
const highScoreEl = document.getElementById("high-score");
const startOverlay = document.getElementById("start-overlay");
const gameOverOverlay = document.getElementById("game-over-overlay");
const finalScoreEl = document.getElementById("final-score");
const finalHighScoreEl = document.getElementById("final-high-score");

// Buttons & Selectors
const btnStart = document.getElementById("btn-start");
const btnRestart = document.getElementById("btn-restart");
const btnModes = document.querySelectorAll("[data-mode]");
const btnSounds = document.querySelectorAll("[data-sound]");
const btnDifficulties = document.querySelectorAll("[data-difficulty]");
const btnCollisions = document.querySelectorAll("[data-collision]");

// Game Settings & State
let gameInterval = null;
let direction = "right";
let nextDirection = "right";
let score = 0;
let highScore = parseInt(localStorage.getItem("snake_high_score") || "0", 10);

const settings = {
    mode: "wrap", // classic (dies on wall), sandbox (blocked at wall), wrap (wraps around)
    sound: "all", // mute, sfx, all (sfx + music)
    difficulty: "medium", // easy (130ms), medium (90ms), hard (55ms)
    selfCollision: "on" // on, off
};

// Speed Mapping (ms per tick)
const speeds = {
    easy: 130,
    medium: 90,
    hard: 55
};

// Snake state representation
// snake[0] is head, snake[1...] are body segments
let snake = [];
let food = { x: 0, y: 0 };
let gameActive = false;

// Initialize High Scores on Load
highScoreEl.textContent = highScore;

// 1. Reactive Proxies for State Management (inspired by reference game code)
const snakeHeadProxy = new Proxy({ x: 0, y: 0 }, {
    set(target, prop, value) {
        target[prop] = value;
        if (prop === "x") {
            snakeHeadEl.style.left = `${value * GRID_SIZE}px`;
        } else if (prop === "y") {
            snakeHeadEl.style.top = `${value * GRID_SIZE}px`;
        }
        return true;
    }
});

const foodProxy = new Proxy({ x: 0, y: 0 }, {
    set(target, prop, value) {
        target[prop] = value;
        if (prop === "x") {
            appleEl.style.left = `${value * GRID_SIZE}px`;
        } else if (prop === "y") {
            appleEl.style.top = `${value * GRID_SIZE}px`;
        }
        return true;
    }
});

// Setup Responsive scaling
function handleResize() {
    const scaleContainer = document.querySelector('.scale-container');
    if (!scaleContainer) return;
    const parentWidth = scaleContainer.parentElement.clientWidth;
    const targetWidth = 1005;
    
    if (parentWidth < targetWidth + 40) {
        const scale = (parentWidth - 20) / targetWidth;
        document.documentElement.style.setProperty('--scale', scale);
    } else {
        document.documentElement.style.setProperty('--scale', '1');
    }
}
window.addEventListener('resize', handleResize);
window.addEventListener('DOMContentLoaded', handleResize);

// 2. Settings Management
function initSettings() {
    // Mode (Classic / Sandbox / Wrap)
    btnModes.forEach(btn => {
        btn.addEventListener("click", () => {
            btnModes.forEach(b => b.classList.remove("active", "neon-theme"));
            btn.classList.add("active", "neon-theme");
            settings.mode = btn.dataset.mode;
        });
    });

    // Sound (Mute / SFX / All)
    btnSounds.forEach(btn => {
        btn.addEventListener("click", () => {
            btnSounds.forEach(b => b.classList.remove("active", "neon-theme"));
            btn.classList.add("active", "neon-theme");
            settings.sound = btn.dataset.sound;
            
            // Apply audio setting
            if (typeof setAudioMode === "function") {
                setAudioMode(settings.sound);
            }
        });
    });

    // Difficulty (Easy / Medium / Hard)
    btnDifficulties.forEach(btn => {
        btn.addEventListener("click", () => {
            btnDifficulties.forEach(b => b.classList.remove("active", "neon-theme"));
            btn.classList.add("active", "neon-theme");
            settings.difficulty = btn.dataset.difficulty;
        });
    });

    // Self-collision (On / Off)
    btnCollisions.forEach(btn => {
        btn.addEventListener("click", () => {
            btnCollisions.forEach(b => b.classList.remove("active", "neon-theme"));
            btn.classList.add("active", "neon-theme");
            settings.selfCollision = btn.dataset.collision;
        });
    });
}

// 3. Core Game Mechanics
function initGame() {
    score = 0;
    scoreEl.textContent = "0";
    direction = "right";
    nextDirection = "right";
    
    // Clear old snake body elements
    const bodyEls = container.querySelectorAll(".snakePart");
    bodyEls.forEach(el => el.remove());
    
    // Initialize Snake in grid center
    const startX = Math.floor(COLS / 3);
    const startY = Math.floor(ROWS / 2);
    
    snake = [
        { x: startX, y: startY },
        { x: startX - 1, y: startY },
        { x: startX - 2, y: startY }
    ];
    
    // Position head proxy
    snakeHeadProxy.x = snake[0].x;
    snakeHeadProxy.y = snake[0].y;
    
    // Create DOM elements for body parts
    for (let i = 1; i < snake.length; i++) {
        createBodySegment(snake[i].x, snake[i].y, i);
    }
    
    spawnFood();
}

function createBodySegment(x, y, index) {
    const el = document.createElement("div");
    el.className = "snakePart";
    el.id = `snake-part-${index}`;
    el.style.left = `${x * GRID_SIZE}px`;
    el.style.top = `${y * GRID_SIZE}px`;
    container.appendChild(el);
}

function spawnFood() {
    let newFood;
    let onSnake = true;
    
    while (onSnake) {
        newFood = {
            x: Math.floor(Math.random() * COLS),
            y: Math.floor(Math.random() * ROWS)
        };
        
        onSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    }
    
    food = newFood;
    foodProxy.x = food.x;
    foodProxy.y = food.y;
}

function step() {
    if (!gameActive) return;
    
    direction = nextDirection;
    let head = { ...snake[0] };
    
    // Apply direction movement
    if (direction === "up") head.y -= 1;
    else if (direction === "down") head.y += 1;
    else if (direction === "left") head.x -= 1;
    else if (direction === "right") head.x += 1;
    
    // Play move sound tick
    if (typeof playMoveTick === "function") {
        playMoveTick();
    }
    
    // Boundary handling
    if (settings.mode === "classic") {
        if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
            endGame();
            return;
        }
    } else if (settings.mode === "sandbox") {
        if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
            // Blocked, don't move head, just keep playing
            return;
        }
    } else if (settings.mode === "wrap") {
        if (head.x < 0) head.x = COLS - 1;
        else if (head.x >= COLS) head.x = 0;
        
        if (head.y < 0) head.y = ROWS - 1;
        else if (head.y >= ROWS) head.y = 0;
    }
    
    // Self-collision handling
    if (settings.selfCollision === "on") {
        // Skip check for the very end of tail, which will move out of the way
        const collided = snake.slice(1, -1).some(segment => segment.x === head.x && segment.y === head.y);
        if (collided) {
            endGame();
            return;
        }
    }
    
    // Prepend head to array
    snake.unshift(head);
    snakeHeadProxy.x = head.x;
    snakeHeadProxy.y = head.y;
    
    // Check if apple is eaten
    if (head.x === food.x && head.y === food.y) {
        score++;
        scoreEl.textContent = score;
        if (score > highScore) {
            highScore = score;
            highScoreEl.textContent = highScore;
            localStorage.setItem("snake_high_score", highScore.toString());
        }
        
        if (typeof playEatSound === "function") {
            playEatSound();
        }
        
        if (score === 1 && typeof startMusic === "function" && settings.sound === "all") {
            startMusic();
        }
        
        // Spawn segment at the end of the snake
        createBodySegment(snake[snake.length - 1].x, snake[snake.length - 1].y, snake.length - 1);
        spawnFood();
    } else {
        // Remove tail coordinates
        const tail = snake.pop();
        
        // Update DOM body segment elements to match new positions
        for (let i = 1; i < snake.length; i++) {
            const el = document.getElementById(`snake-part-${i}`);
            if (el) {
                el.style.left = `${snake[i].x * GRID_SIZE}px`;
                el.style.top = `${snake[i].y * GRID_SIZE}px`;
            }
        }
    }
}

// 4. Game Controls / Overlays
function startGame() {
    initGame();
    gameActive = true;
    startOverlay.classList.remove("show");
    gameOverOverlay.classList.remove("show");
    container.classList.add("active-game");
    
    // Music is started in step() when score reaches 1
    
    // Start loop
    const speedMs = speeds[settings.difficulty];
    gameInterval = setInterval(step, speedMs);
}

function endGame() {
    gameActive = false;
    clearInterval(gameInterval);
    container.classList.remove("active-game");
    
    if (typeof stopMusic === "function") {
        stopMusic();
    }
    if (typeof playDeathSound === "function") {
        playDeathSound();
    }
    
    finalScoreEl.textContent = score;
    finalHighScoreEl.textContent = highScore;
    gameOverOverlay.classList.add("show");
}

// Direction Handler with turning validation
function changeDirection(newDir) {
    if (!gameActive) return;
    
    // Prevent 180 degree turns
    if (newDir === "up" && direction === "down") return;
    if (newDir === "down" && direction === "up") return;
    if (newDir === "left" && direction === "right") return;
    if (newDir === "right" && direction === "left") return;
    
    nextDirection = newDir;
}

// Input Listeners
document.addEventListener("keydown", (e) => {
    if (!gameActive) return;
    
    switch (e.code) {
        case "ArrowUp":
        case "KeyW":
            changeDirection("up");
            break;
        case "ArrowDown":
        case "KeyS":
            changeDirection("down");
            break;
        case "ArrowLeft":
        case "KeyA":
            changeDirection("left");
            break;
        case "ArrowRight":
        case "KeyD":
            changeDirection("right");
            break;
    }
});

// Setup Mobile D-pad control elements
function initMobileControls() {
    const dpadUp = document.getElementById("dpad-up");
    const dpadDown = document.getElementById("dpad-down");
    const dpadLeft = document.getElementById("dpad-left");
    const dpadRight = document.getElementById("dpad-right");
    
    if (dpadUp) dpadUp.addEventListener("touchstart", (e) => { e.preventDefault(); changeDirection("up"); });
    if (dpadDown) dpadDown.addEventListener("touchstart", (e) => { e.preventDefault(); changeDirection("down"); });
    if (dpadLeft) dpadLeft.addEventListener("touchstart", (e) => { e.preventDefault(); changeDirection("left"); });
    if (dpadRight) dpadRight.addEventListener("touchstart", (e) => { e.preventDefault(); changeDirection("right"); });
    
    // Mouse fallback for mobile testing on desktops
    if (dpadUp) dpadUp.addEventListener("mousedown", () => changeDirection("up"));
    if (dpadDown) dpadDown.addEventListener("mousedown", () => changeDirection("down"));
    if (dpadLeft) dpadLeft.addEventListener("mousedown", () => changeDirection("left"));
    if (dpadRight) dpadRight.addEventListener("mousedown", () => changeDirection("right"));

    // Mobile Swipe Handler
    let touchStartX = 0;
    let touchStartY = 0;
    
    container.addEventListener("touchstart", (e) => {
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });
    
    container.addEventListener("touchend", (e) => {
        if (!gameActive) return;
        
        const diffX = e.changedTouches[0].screenX - touchStartX;
        const diffY = e.changedTouches[0].screenY - touchStartY;
        
        // Ensure the swipe is significant enough
        if (Math.abs(diffX) > 30 || Math.abs(diffY) > 30) {
            if (Math.abs(diffX) > Math.abs(diffY)) {
                if (diffX > 0) changeDirection("right");
                else changeDirection("left");
            } else {
                if (diffY > 0) changeDirection("down");
                else changeDirection("up");
            }
        }
    }, { passive: true });
}

// 5. Wire everything on load
window.addEventListener("DOMContentLoaded", () => {
    initSettings();
    initMobileControls();
    handleResize();
    
    btnStart.addEventListener("click", () => {
        if (typeof initAudio === "function") initAudio();
        startGame();
    });
    btnRestart.addEventListener("click", () => {
        if (typeof initAudio === "function") initAudio();
        startGame();
    });
});
