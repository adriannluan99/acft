const gameBoard = document.querySelector('.game-board');
const ana = document.querySelector('.ana');
const startScreen = document.querySelector('.start-screen');
const gameOverScreen = document.querySelector('.game-over-screen');
const startButton = document.querySelector('.start-button');
const restartButton = document.querySelector('.restart-button');
const scoreElement = document.querySelector('.score');
const recordElement = document.querySelector('.record');
const finalScoreElement = document.querySelector('.final-score');
const newRecordMessage = document.querySelector('.new-record');

const recordKey = 'acftRecord';
const originalAnaSrc = ana.getAttribute('src');
let score = 0;
let record = Number(localStorage.getItem(recordKey)) || 0;
let startedAt = 0;
let running = false;
let pausedAt = null;
let gameFrame = null;
let nextObstacleTimer = null;
let nextObstacleAt = null;
let remainingObstacleDelay = null;
let lastObstacleVariation = '';
const characterHitboxInsets = { left: 0.21, right: 0.305, top: 0.035, bottom: 0.015 };
const pineappleHitboxInsets = { left: 0.2, right: 0.3, top: 0.03, bottom: 0.05 };

const obstacleVariations = [
    { name: 'classic', className: '', pines: [''] },
    { name: 'small', className: '', pines: ['pine--small'] },
    { name: 'large', className: '', pines: ['pine--large'] },
    { name: 'pair', className: 'obstacle--pair', pines: ['', 'pine--small'] },
    { name: 'flying', className: 'obstacle--flying', pines: ['pine--small'] }
];

const getGameSpeed = () => Math.min(1 + score / 1000, 1.6);

recordElement.textContent = record;

const jump = () => {
    if (!running || ana.classList.contains('jump')) {
        return;
    }

    ana.classList.add('jump');
};

const overlaps = (first, second) => (
    first.left < second.right &&
    first.right > second.left &&
    first.top < second.bottom &&
    first.bottom > second.top
);

const getHitbox = (element, insets) => {
    const bounds = element.getBoundingClientRect();

    return {
        left: bounds.left + bounds.width * insets.left,
        right: bounds.right - bounds.width * insets.right,
        top: bounds.top + bounds.height * insets.top,
        bottom: bounds.bottom - bounds.height * insets.bottom
    };
};

const spawnObstacle = () => {
    if (!running) {
        return;
    }

    const availableVariations = obstacleVariations.filter(
        (variation) => variation.name !== lastObstacleVariation
    );
    const variation = availableVariations[
        Math.floor(Math.random() * availableVariations.length)
    ];
    const obstacle = document.createElement('div');

    lastObstacleVariation = variation.name;
    obstacle.className = `obstacle ${variation.className}`.trim();
    obstacle.setAttribute('aria-hidden', 'true');
    obstacle.style.animationDuration = `${2000 / getGameSpeed()}ms`;

    variation.pines.forEach((pineClass) => {
        const pine = document.createElement('img');
        pine.src = 'imagens/pine.png';
        pine.className = `pine ${pineClass}`.trim();
        pine.alt = '';
        obstacle.append(pine);
    });

    obstacle.addEventListener('animationend', () => {
        obstacle.remove();
        const delay = (500 + Math.random() * 700) / getGameSpeed();
        if (running) {
            scheduleNextObstacle(delay);
        } else if (pausedAt !== null) {
            remainingObstacleDelay = delay;
        }
    });

    gameBoard.append(obstacle);
};

const scheduleNextObstacle = (delay) => {
    nextObstacleAt = performance.now() + delay;
    nextObstacleTimer = window.setTimeout(() => {
        nextObstacleTimer = null;
        nextObstacleAt = null;
        remainingObstacleDelay = null;
        spawnObstacle();
    }, delay);
};

const endGame = () => {
    running = false;
    pausedAt = null;
    if (gameFrame !== null) {
        window.cancelAnimationFrame(gameFrame);
        gameFrame = null;
    }
    window.clearTimeout(nextObstacleTimer);
    nextObstacleTimer = null;
    nextObstacleAt = null;
    remainingObstacleDelay = null;
    gameBoard.classList.remove('is-running');
    ana.classList.remove('jump');
    ana.src = 'imagens/over.PNG';

    finalScoreElement.textContent = score;
    if (score > record) {
        record = score;
        recordElement.textContent = record;
        localStorage.setItem(recordKey, record);
        newRecordMessage.hidden = false;
    } else {
        newRecordMessage.hidden = true;
    }

    gameOverScreen.hidden = false;
};

const updateGame = (now) => {
    gameFrame = null;
    if (!running) {
        return;
    }

    score = Math.floor((now - startedAt) / 100);
    scoreElement.textContent = score;

    const characterHitbox = getHitbox(ana, characterHitboxInsets);
    const pines = gameBoard.querySelectorAll('.pine');
    const hasCollision = Array.from(pines).some(
        (pine) => overlaps(characterHitbox, getHitbox(pine, pineappleHitboxInsets))
    );

    if (hasCollision) {
        endGame();
        return;
    }

    gameFrame = window.requestAnimationFrame(updateGame);
};

const startGame = () => {
    score = 0;
    scoreElement.textContent = score;
    startedAt = performance.now();
    running = true;
    pausedAt = null;
    remainingObstacleDelay = null;
    window.clearTimeout(nextObstacleTimer);
    nextObstacleTimer = null;
    nextObstacleAt = null;
    lastObstacleVariation = '';
    gameBoard.querySelectorAll('.obstacle').forEach((obstacle) => obstacle.remove());

    startScreen.hidden = true;
    gameOverScreen.hidden = true;
    ana.src = originalAnaSrc;
    ana.classList.remove('jump');

    gameBoard.classList.add('is-running');
    spawnObstacle();
    gameFrame = window.requestAnimationFrame(updateGame);
};

document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) {
        running = false;
        pausedAt = performance.now();
        gameBoard.classList.remove('is-running');

        if (nextObstacleTimer !== null) {
            remainingObstacleDelay = Math.max(0, nextObstacleAt - pausedAt);
            window.clearTimeout(nextObstacleTimer);
            nextObstacleTimer = null;
            nextObstacleAt = null;
        }

        if (gameFrame !== null) {
            window.cancelAnimationFrame(gameFrame);
            gameFrame = null;
        }
        return;
    }

    if (!document.hidden && pausedAt !== null) {
        const now = performance.now();
        startedAt += now - pausedAt;
        pausedAt = null;
        running = true;
        gameBoard.classList.add('is-running');

        if (remainingObstacleDelay !== null) {
            const delay = remainingObstacleDelay;
            remainingObstacleDelay = null;
            scheduleNextObstacle(delay);
        }

        gameFrame = window.requestAnimationFrame(updateGame);
    }
});

ana.addEventListener('animationend', (event) => {
    if (event.animationName === 'jump') {
        ana.classList.remove('jump');
    }
});

startButton.addEventListener('click', startGame);
restartButton.addEventListener('click', startGame);

document.addEventListener('keydown', (event) => {
    if ((event.code === 'Space' || event.code === 'ArrowUp') && !event.repeat) {
        event.preventDefault();
        jump();
    }
});

gameBoard.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('button')) {
        jump();
    }
});
