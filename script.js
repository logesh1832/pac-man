const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

console.log('Game script loaded');

// ##################
// # AUDIO HANDLING #
// ##################
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(frequency, duration) {
    if (!audioCtx) return;
    const oscillator = audioCtx.createOscillator();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);
    oscillator.connect(audioCtx.destination);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration);
}

function playDotSound() {
    playSound(440, 0.05);
}

function playPowerPelletSound() {
    playSound(880, 0.2);
}

function playEatGhostSound() {
    playSound(220, 0.3);
}

function playDeathSound() {
    playSound(440, 0.1);
    setTimeout(() => playSound(330, 0.1), 100);
    setTimeout(() => playSound(220, 0.1), 200);
    setTimeout(() => playSound(110, 0.2), 300);
}

const tileSize = 32;

// ########################
// # GAME SETUP & GLOBALS #
// ########################

// Game constants
const DOT_SCORE = 10;
const POWER_PELLET_SCORE = 50;
const GHOST_SCORE = 200;
const FRIGHTENED_DURATION = 60; // in game ticks/moves

const canvasWidth = 14 * tileSize;
const canvasHeight = 15 * tileSize;

canvas.width = canvasWidth;
canvas.height = canvasHeight;

const level1 = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,3,1],
    [1,2,1,1,2,1,1,1,1,2,1,1,2,1],
    [1,3,1,1,2,1,1,1,1,2,1,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,2,1,2,1,2,1,1,1],
    [1,2,2,2,2,1,2,1,2,1,2,2,2,1],
    [1,1,1,1,2,1,1,1,1,1,2,1,1,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,1,1,1,1,1,1,1,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,3,1],
    [1,2,1,1,1,2,1,1,1,2,1,1,1,1],
    [1,3,2,2,1,2,2,2,2,2,1,2,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

const level2 = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,3,2,2,2,2,1,1,2,2,2,2,3,1],
    [1,2,1,1,1,2,1,1,2,1,1,1,2,1],
    [1,2,1,2,2,2,2,2,2,2,2,1,2,1],
    [1,2,1,2,1,1,2,2,1,1,2,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,1,1,2,1,1,0,0,1,1,2,1,1,1],
    [1,1,1,2,1,1,0,0,1,1,2,1,1,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,2,1,1,2,2,1,1,2,1,2,1],
    [1,2,1,2,2,2,2,2,2,2,2,1,2,1],
    [1,2,1,1,1,2,1,1,2,1,1,1,2,1],
    [1,3,2,2,2,2,1,1,2,2,2,2,3,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

const level3 = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,3,2,1,2,1,2,1,2,1,2,1,3,1],
    [1,2,2,1,2,1,2,1,2,1,2,1,2,1],
    [1,1,2,1,2,1,2,1,2,1,2,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,1,2,1,0,1,2,1,1,1,1],
    [1,2,2,2,1,2,1,0,1,2,1,2,2,1],
    [1,1,1,2,1,2,1,0,1,2,1,2,1,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,1,1,1,2,1,1,2,1],
    [1,2,1,1,2,2,2,2,2,2,1,1,2,1],
    [1,2,2,2,2,1,1,2,1,1,2,2,2,1],
    [1,3,1,1,1,1,1,2,1,1,1,1,3,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

const levels = [level1, level2, level3];
let currentLevel = 0;
let map = [];

let score = 0;
let lives = 3;
let frightenedTimer = 0;
let gameOver = false;
let gameWin = false;

const pacman = {
    x: 1, // starting x position
    y: 1, // starting y position
    direction: 'right',
    mouthOpen: 0.2,
    mouthSpeed: 0.05,
};

const ghosts = [
    { x: 6, y: 6, startX: 6, startY: 6, color: 'red', direction: 'right', state: 'normal' },
    { x: 7, y: 6, startX: 7, startY: 6, color: 'pink', direction: 'left', state: 'normal' },
    { x: 6, y: 7, startX: 6, startY: 7, color: 'cyan', direction: 'up', state: 'normal' },
    { x: 7, y: 7, startX: 7, startY: 7, color: 'orange', direction: 'down', state: 'normal' }
];

// #####################
// # DRAWING FUNCTIONS #
// #####################

function drawGhosts() {
    ghosts.forEach(ghost => {
        if (ghost.state === 'frightened') {
            ctx.fillStyle = 'blue';
        } else {
            ctx.fillStyle = ghost.color;
        }
        // Simple rectangle for ghost body
        ctx.fillRect(ghost.x * tileSize, ghost.y * tileSize, tileSize, tileSize);

        // Eyes
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(ghost.x * tileSize + tileSize / 3, ghost.y * tileSize + tileSize / 3, tileSize / 6, 0, 2 * Math.PI);
        ctx.arc(ghost.x * tileSize + tileSize * 2/3, ghost.y * tileSize + tileSize / 3, tileSize / 6, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(ghost.x * tileSize + tileSize / 3, ghost.y * tileSize + tileSize / 3, tileSize / 12, 0, 2 * Math.PI);
        ctx.arc(ghost.x * tileSize + tileSize * 2/3, ghost.y * tileSize + tileSize / 3, tileSize / 12, 0, 2 * Math.PI);
        ctx.fill();
    });
}

// #################
// # GAME LOGIC    #
// #################

function updateGhosts() {
    ghosts.forEach(ghost => {
        const possibleMoves = [];
        const { x, y, direction } = ghost;

        // Check available directions
        if (map[y - 1] !== undefined && map[y - 1][x] !== 1) possibleMoves.push('up');
        if (map[y + 1] !== undefined && map[y + 1][x] !== 1) possibleMoves.push('down');
        if (map[y][x - 1] !== undefined && map[y][x - 1] !== 1) possibleMoves.push('left');
        if (map[y][x + 1] !== undefined && map[y][x + 1] !== 1) possibleMoves.push('right');

        const oppositeDirection = {
            'up': 'down', 'down': 'up', 'left': 'right', 'right': 'left'
        }[direction];

        let validMoves = possibleMoves;
        if (validMoves.length > 1) {
            validMoves = validMoves.filter(move => move !== oppositeDirection);
        }

        if (validMoves.length > 0) {
            const randomMove = validMoves[Math.floor(Math.random() * validMoves.length)];
            ghost.direction = randomMove;

            if (randomMove === 'up') ghost.y--;
            else if (randomMove === 'down') ghost.y++;
            else if (randomMove === 'left') ghost.x--;
            else if (randomMove === 'right') ghost.x++;
        }
    });
}

function checkCollision() {
    ghosts.forEach(ghost => {
        if (pacman.x === ghost.x && pacman.y === ghost.y) {
            if (ghost.state === 'frightened') {
                score += GHOST_SCORE;
                ghost.x = ghost.startX;
                ghost.y = ghost.startY;
                playEatGhostSound();
            } else {
                lives--;
                playDeathSound();
                if (lives === 0) {
                    gameOver = true;
                } else {
                    pacman.x = 1;
                    pacman.y = 1;
                }
            }
        }
    });
}

function loadLevel() {
    map = JSON.parse(JSON.stringify(levels[currentLevel]));
    pacman.x = 1;
    pacman.y = 1;
    ghosts.forEach(ghost => {
        ghost.x = ghost.startX;
        ghost.y = ghost.startY;
        ghost.state = 'normal';
    });
    frightenedTimer = 0;
}

function checkWinCondition() {
    for (let y = 0; y < map.length; y++) {
        for (let x = 0; x < map[y].length; x++) {
            if (map[y][x] === 2 || map[y][x] === 3) {
                return; // Game not won yet
            }
        }
    }
    currentLevel++;
    if (currentLevel < levels.length) {
        loadLevel();
    } else {
        gameWin = true;
        gameOver = true; // All levels completed
    }
}

function drawMaze() {
    for(let y = 0; y < map.length; y++) {
        for(let x = 0; x < map[y].length; x++) {
            if (map[y][x] === 1) { // Wall
                ctx.fillStyle = 'blue';
                ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
            } else if (map[y][x] === 2) { // Dot
                ctx.fillStyle = 'yellow';
                ctx.beginPath();
                ctx.arc(x * tileSize + tileSize / 2, y * tileSize + tileSize / 2, 3, 0, 2 * Math.PI);
                ctx.fill();
            } else if (map[y][x] === 3) { // Power Pellet
                ctx.fillStyle = 'yellow';
                ctx.beginPath();
                ctx.arc(x * tileSize + tileSize / 2, y * tileSize + tileSize / 2, 8, 0, 2 * Math.PI);
                ctx.fill();
            }
        }
    }
}

function drawUI() {
    ctx.fillStyle = 'white';
    ctx.font = '16px "Press Start 2P"';
    ctx.fillText('SCORE: ' + score, tileSize, canvas.height - 10);
    ctx.fillText('LIVES: ' + lives, canvas.width - tileSize * 5, canvas.height - 10);
}

function drawPacman() {
    ctx.save();
    ctx.translate(pacman.x * tileSize + tileSize / 2, pacman.y * tileSize + tileSize / 2);

    let angle = 0;
    if (pacman.direction === 'left') angle = Math.PI;
    if (pacman.direction === 'up') angle = -Math.PI / 2;
    if (pacman.direction === 'down') angle = Math.PI / 2;

    ctx.rotate(angle);

    ctx.fillStyle = 'yellow';
    ctx.beginPath();
    ctx.arc(0, 0, tileSize / 2 - 2, pacman.mouthOpen * Math.PI, (2 - pacman.mouthOpen) * Math.PI);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
}

// ################
// # MAIN GAME LOOP #
// ################

function gameLoop() {
    if (gameOver) {
        ctx.fillStyle = 'white';
        ctx.font = '30px "Press Start 2P"';
        ctx.textAlign = 'center';
        const message = gameWin ? 'YOU WIN!' : 'GAME OVER';
        ctx.fillText(message, canvas.width / 2, canvas.height / 2);
        return;
    }

    pacman.mouthOpen += pacman.mouthSpeed;
    if (pacman.mouthOpen > 0.4 || pacman.mouthOpen < 0) {
        pacman.mouthSpeed = -pacman.mouthSpeed;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawMaze();
    drawPacman();
    drawGhosts();
    drawUI();
    requestAnimationFrame(gameLoop);
}

document.addEventListener('keydown', (event) => {
    if (gameOver) {
        // Reset game on key press
        if (event.key) {
            gameOver = false;
            score = 0;
            lives = 3;
            currentLevel = 0;
            loadLevel();
            return;
        }
    }
    let newX = pacman.x;
    let newY = pacman.y;

    if (event.key === 'ArrowUp') {
        newY--;
        pacman.direction = 'up';
    } else if (event.key === 'ArrowDown') {
        newY++;
        pacman.direction = 'down';
    } else if (event.key === 'ArrowLeft') {
        newX--;
        pacman.direction = 'left';
    } else if (event.key === 'ArrowRight') {
        newX++;
        pacman.direction = 'right';
    }

    // Check for wall collision
    if (map[newY] !== undefined && map[newY][newX] !== undefined && map[newY][newX] !== 1) {
        pacman.x = newX;
        pacman.y = newY;

        // Eat dot or power pellet
        if (map[pacman.y][pacman.x] === 2) { // Dot
            score += DOT_SCORE;
            map[pacman.y][pacman.x] = 0;
            playDotSound();
            checkWinCondition();
        } else if (map[pacman.y][pacman.x] === 3) { // Power Pellet
            score += POWER_PELLET_SCORE;
            map[pacman.y][pacman.x] = 0;
            frightenedTimer = FRIGHTENED_DURATION;
            ghosts.forEach(ghost => ghost.state = 'frightened');
            playPowerPelletSound();
            checkWinCondition();
        }

        if (frightenedTimer > 0) {
            frightenedTimer--;
            if (frightenedTimer === 0) {
                ghosts.forEach(ghost => ghost.state = 'normal');
            }
        }

        updateGhosts();
        checkCollision();
    }
});

loadLevel();
gameLoop();
