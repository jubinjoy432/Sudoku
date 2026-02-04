document.addEventListener('DOMContentLoaded', () => {
    const gridElement = document.getElementById('grid');
    const timerElement = document.getElementById('timer');
    newGameBtn = document.getElementById('new-game-btn');
    checkBtn = document.getElementById('check-btn');
    const modalOverlay = document.getElementById('modal-overlay');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const finalTimeSpan = document.getElementById('final-time');

    let grid = Array(9).fill().map(() => Array(9).fill(0));
    let initialGrid = Array(9).fill().map(() => Array(9).fill(0));
    let selectedCell = null;
    let timerInterval;
    let seconds = 0;
    let isGameActive = false;

    // Initialize Game
    init();

    function init() {
        createGridUI();
        setupControls();
        startNewGame();
    }

    function createGridUI() {
        gridElement.innerHTML = '';
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                const cell = document.createElement('div');
                cell.classList.add('cell');
                cell.dataset.row = r;
                cell.dataset.col = c;
                cell.addEventListener('click', () => selectCell(cell, r, c));
                gridElement.appendChild(cell);
            }
        }
    }

    // Sudoku Generation Logic (Backtracking)
    function generateSudoku() {
        // Clear grid
        grid = Array(9).fill().map(() => Array(9).fill(0));
        fillGrid(grid);
        // Copy full solution if needed, but for now we just need a solvable puzzle
        // We will remove numbers to create the puzzle
        initialGrid = JSON.parse(JSON.stringify(grid)); // deep copy of full solution

        // Remove random cells (difficulty: remove ~40 cells)
        let attempts = 40;
        while (attempts > 0) {
            let r = Math.floor(Math.random() * 9);
            let c = Math.floor(Math.random() * 9);
            if (grid[r][c] !== 0) {
                grid[r][c] = 0;
                attempts--;
            }
        }

        // Store the puzzle state
        initialGrid = JSON.parse(JSON.stringify(grid));
    }

    function fillGrid(board) {
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                if (board[r][c] === 0) {
                    let nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
                    shuffle(nums);

                    for (let num of nums) {
                        if (isValid(board, r, c, num)) {
                            board[r][c] = num;
                            if (fillGrid(board)) return true;
                            board[r][c] = 0;
                        }
                    }
                    return false;
                }
            }
        }
        return true;
    }

    function isValid(board, r, c, num) {
        for (let i = 0; i < 9; i++) {
            if (board[r][i] === num && i !== c) return false;
            if (board[i][c] === num && i !== r) return false;

            let boxR = 3 * Math.floor(r / 3) + Math.floor(i / 3);
            let boxC = 3 * Math.floor(c / 3) + i % 3;
            if (board[boxR][boxC] === num && (boxR !== r || boxC !== c)) return false;
        }
        return true;
    }

    function shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    function startNewGame() {
        generateSudoku();
        renderGrid();
        resetTimer();
        startTimer();
        isGameActive = true;

        // Clear all error/success states
        document.querySelectorAll('.cell').forEach(c => {
            c.classList.remove('error', 'selected', 'related');
        });
    }

    function renderGrid() {
        const cells = document.querySelectorAll('.cell');
        cells.forEach(cell => {
            const r = parseInt(cell.dataset.row);
            const c = parseInt(cell.dataset.col);
            const val = grid[r][c];

            cell.textContent = val === 0 ? '' : val;
            cell.classList.remove('fixed', 'user-input', 'error');

            if (initialGrid[r][c] !== 0) {
                cell.classList.add('fixed');
            } else if (val !== 0) {
                cell.classList.add('user-input');
            }
        });
    }

    function selectCell(cell, r, c) {
        if (!isGameActive) return;

        if (selectedCell) selectedCell.classList.remove('selected');
        document.querySelectorAll('.cell').forEach(c => c.classList.remove('related'));

        selectedCell = cell;
        selectedCell.classList.add('selected');

        // Highlight related row, col, box
        document.querySelectorAll('.cell').forEach(el => {
            let rr = parseInt(el.dataset.row);
            let cc = parseInt(el.dataset.col);
            if (rr === r || cc === c ||
                (Math.floor(rr / 3) === Math.floor(r / 3) && Math.floor(cc / 3) === Math.floor(c / 3))) {
                el.classList.add('related');
            }
        });
    }

    function setupControls() {
        // Numpad interaction
        document.querySelectorAll('.num-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (!selectedCell || cellIsFixed(selectedCell)) return;
                const num = parseInt(btn.dataset.num);
                // Actually button might be delete/backspace handled separately but here we have numbers
                // If it is regular number
                if (btn.id === 'clear-btn') {
                    updateCell(0);
                } else {
                    updateCell(num);
                }
            });
        });

        document.getElementById('clear-btn').addEventListener('click', () => {
            if (!selectedCell || cellIsFixed(selectedCell)) return;
            updateCell(0);
        });

        // Keyboard interaction
        // Keyboard interaction
        document.addEventListener('keydown', (e) => {
            if (!isGameActive) return;

            // Navigation
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                if (!selectedCell) {
                    selectCell(document.querySelector('.cell[data-row="0"][data-col="0"]'), 0, 0);
                    return;
                }

                let r = parseInt(selectedCell.dataset.row);
                let c = parseInt(selectedCell.dataset.col);

                if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
                if (e.key === 'ArrowDown') r = Math.min(8, r + 1);
                if (e.key === 'ArrowLeft') c = Math.max(0, c - 1);
                if (e.key === 'ArrowRight') c = Math.min(8, c + 1);

                const nextCell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
                selectCell(nextCell, r, c);
                return;
            }

            // Input (only if cell is selected and not fixed)
            if (!selectedCell || cellIsFixed(selectedCell)) return;

            const key = e.key;
            if (key >= '1' && key <= '9') {
                updateCell(parseInt(key));
            } else if (key === 'Backspace' || key === 'Delete') {
                updateCell(0);
            }
        });

        newGameBtn.addEventListener('click', startNewGame);

        checkBtn.addEventListener('click', checkSolution);

        closeModalBtn.addEventListener('click', () => {
            modalOverlay.classList.remove('show');
            startNewGame();
        });
    }

    function cellIsFixed(cell) {
        const r = parseInt(cell.dataset.row);
        const c = parseInt(cell.dataset.col);
        return initialGrid[r][c] !== 0;
    }

    function updateCell(num) {
        const r = parseInt(selectedCell.dataset.row);
        const c = parseInt(selectedCell.dataset.col);

        grid[r][c] = num;
        selectedCell.textContent = num === 0 ? '' : num;

        if (num === 0) {
            selectedCell.classList.remove('user-input');
        } else {
            selectedCell.classList.add('user-input');
        }

        // Clear errors on update
        selectedCell.classList.remove('error');
    }

    function checkSolution() {
        let errors = 0;
        let isFull = true;
        const cells = document.querySelectorAll('.cell');

        cells.forEach(cell => cell.classList.remove('error'));

        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                const val = grid[r][c];
                if (val === 0) {
                    isFull = false;
                    continue;
                }

                if (!isValid(grid, r, c, val)) {
                    errors++;
                    const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
                    cell.classList.add('error');
                }
            }
        }

        if (errors === 0 && isFull) {
            gameWon();
        } else if (errors === 0 && !isFull) {
            showToast('So far so good! Keep going.', 'success');
        } else {
            showToast(`${errors} error${errors > 1 ? 's' : ''} found! Check the red boxes.`, 'error');
        }
    }

    function showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = 'toast show ' + type;

        setTimeout(() => {
            toast.className = 'toast';
        }, 3000);
    }

    // Timer Logic
    function startTimer() {
        seconds = 0;
        clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            seconds++;
            const m = Math.floor(seconds / 60).toString().padStart(2, '0');
            const s = (seconds % 60).toString().padStart(2, '0');
            timerElement.textContent = `${m}:${s}`;
        }, 1000);
    }

    function resetTimer() {
        clearInterval(timerInterval);
        timerElement.textContent = '00:00';
    }

    function gameWon() {
        isGameActive = false;
        clearInterval(timerInterval);
        finalTimeSpan.textContent = timerElement.textContent;
        modalOverlay.classList.add('show');
        startConfetti();
    }

    // Confetti / Fireworks Logic
    function startConfetti() {
        const canvas = document.getElementById('confetti-canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const particles = [];
        const colors = ['#f472b6', '#38bdf8', '#a78bfa', '#34d399', '#facc15'];

        function createParticle(x, y) {
            const count = 30; // particles per explosion
            for (let i = 0; i < count; i++) {
                particles.push({
                    x: x,
                    y: y,
                    vx: (Math.random() - 0.5) * 10,
                    vy: (Math.random() - 0.5) * 10,
                    alpha: 1,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    size: Math.random() * 4 + 2
                });
            }
        }

        // Auto fireworks
        let interval = setInterval(() => {
            if (!modalOverlay.classList.contains('show')) {
                clearInterval(interval);
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                return;
            }
            createParticle(
                Math.random() * canvas.width,
                Math.random() * canvas.height * 0.5
            );
        }, 500);

        function animate() {
            if (!modalOverlay.classList.contains('show')) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            for (let i = 0; i < particles.length; i++) {
                let p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.05; // gravity
                p.alpha -= 0.01;

                ctx.fillStyle = p.color;
                ctx.globalAlpha = p.alpha;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();

                if (p.alpha <= 0) {
                    particles.splice(i, 1);
                    i--;
                }
            }
            requestAnimationFrame(animate);
        }

        // Initial bursts
        createParticle(canvas.width / 2, canvas.height / 2);
        animate();

        // Resize handler
        window.addEventListener('resize', () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        });
    }
});
