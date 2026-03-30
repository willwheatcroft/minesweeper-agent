// Game State variables
let ROWS = 16;
let COLS = 16;
let MINES = 40;

let board    = [];
let revealed = [];
let flagged  = [];
let isGameOver  = false;
let isFirstMove = true;
let minesList   = [];
let totalFlags  = 0;

// Functions related to game mode.
function getMode()      { return document.getElementById('modeSelect').value; }
function getAgentType() { return document.getElementById('agentTypeSelect').value; }

function onModeChange() {
    const isAgent = getMode() === 'agent';
    document.getElementById('agentControls').style.display = isAgent ? 'flex' : 'none';
    document.getElementById('agentBtn').style.display      = isAgent ? ''      : 'none';
    if (isAgent && !isGameOver) document.getElementById('agentBtn').disabled = false;
    setStatus(isAgent ? "Agent mode. Press Agent Step to begin." : "Player mode. Click a cell to start.");
}

function onAgentTypeChange() {
    if (!isGameOver) {
        document.getElementById('agentBtn').disabled = false;
        setStatus("Agent changed. Press Agent Step to continue.");
    }
}

// Provides a read-only view of the board for the agent.
function getBoardView() {
    return Object.freeze({
        rows:       ROWS,
        cols:       COLS,
        mines:      MINES,
        totalFlags,
        isFirstMove,
        board:    board.map((row, r) => Object.freeze(
                      row.map((val, c) => revealed[r][c] ? val : null)
                  )),
        revealed: revealed.map(row => Object.freeze([...row])),
        flagged:  flagged.map(row => Object.freeze([...row])),
    });
}

// Handles the agent's turn
function agentStep() {
    if (isGameOver) return;

    const action = getAgentAction(getBoardView(), getAgentType());

    switch (action.type) {
        case 'reveal':
            setStatus(action.reason);
            revealCell(action.r, action.c);
            updateUI();
            if (!isGameOver) checkWin();
            break;

        case 'flag':
            setStatus(action.reason);
            toggleFlag(action.r, action.c);
            updateUI();
            break;

        case 'stuck':
            setStatus("Agent is stuck - no safe deduction possible.", "#e67e22");
            document.getElementById('agentBtn').disabled = true;
            break;
    }
}

// Validating user input in settings.
function validateSettings() {
    const rowVal  = parseInt(document.getElementById('inputRows').value);
    const colVal  = parseInt(document.getElementById('inputCols').value);
    const mineVal = parseInt(document.getElementById('inputMines').value);
    const errEl   = document.getElementById('settingsError');
    const applyBtn = document.getElementById('applyBtn');

    const errors = [];

    if (isNaN(rowVal)  || rowVal  < 4 || rowVal  > 30) errors.push("Rows must be 4-30.");
    if (isNaN(colVal)  || colVal  < 4 || colVal  > 30) errors.push("Cols must be 4-30.");

    const maxMines = (isNaN(rowVal) || isNaN(colVal))
        ? 1
        : Math.max(1, (rowVal * colVal) - 9);

    if (isNaN(mineVal) || mineVal < 1 || mineVal > maxMines)
        errors.push(`Mines must be 1–${maxMines} for this grid size.`);

    if (errors.length > 0) {
        errEl.innerText    = errors.join('  ');
        applyBtn.disabled  = true;
        return false;
    }
    errEl.innerText   = '';
    applyBtn.disabled = false;
    return true;
}

function applySettings() {
    if (!validateSettings()) return;
    ROWS  = parseInt(document.getElementById('inputRows').value);
    COLS  = parseInt(document.getElementById('inputCols').value);
    MINES = parseInt(document.getElementById('inputMines').value);
    initGame();
}

// Game initialization and setup.
function initGame() {
    const boardEl = document.getElementById('board');
    boardEl.innerHTML = '';
    boardEl.style.gridTemplateColumns = `repeat(${COLS}, 35px)`;
    boardEl.style.gridTemplateRows    = `repeat(${ROWS}, 35px)`;

    board = []; revealed = []; flagged = []; minesList = [];
    isGameOver = false; isFirstMove = true; totalFlags = 0;

    updateStats();

    const isAgent = getMode() === 'agent';
    document.getElementById('agentBtn').disabled = !isAgent;
    setStatus(isAgent ? "Board ready. Press Agent Step to begin."
                      : "Board ready. Click a cell to start.");

    for (let r = 0; r < ROWS; r++) {
        board.push(new Array(COLS).fill(0));
        revealed.push(new Array(COLS).fill(false));
        flagged.push(new Array(COLS).fill(false));

        for (let c = 0; c < COLS; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.id = `cell-${r}-${c}`;

            // Player left-click: reveal
            cell.addEventListener('click', () => {
                if (getMode() !== 'player' || isGameOver || flagged[r][c]) return;
                revealCell(r, c);
                updateUI();
                if (!isGameOver) checkWin();
            });

            // Player right-click: toggle flag
            cell.addEventListener('contextmenu', e => {
                e.preventDefault();
                if (getMode() !== 'player' || isGameOver || revealed[r][c]) return;
                toggleFlag(r, c);
                updateUI();
            });

            boardEl.appendChild(cell);
        }
    }
}

// Logic for placing mines on the board after the first move.
function placeMines(safeR, safeC) {
    let placed = 0;
    while (placed < MINES) {
        let r = Math.floor(Math.random() * ROWS);
        let c = Math.floor(Math.random() * COLS);
        if (board[r][c] !== 'M' && Math.max(Math.abs(r - safeR), Math.abs(c - safeC)) > 1) {
            board[r][c] = 'M';
            minesList.push({ r, c });
            placed++;
        }
    }
    for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++)
            if (board[r][c] !== 'M') {
                let count = 0;
                for (let i = -1; i <= 1; i++)
                    for (let j = -1; j <= 1; j++) {
                        const nr = r + i, nc = c + j;
                        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && board[nr][nc] === 'M') count++;
                    }
                board[r][c] = count;
            }
}

// Cell reveal/flag
function revealCell(r, c) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS || revealed[r][c] || flagged[r][c] || isGameOver) return;

    if (isFirstMove) {
        placeMines(r, c);
        isFirstMove = false;
    }

    revealed[r][c] = true;
    const cellEl = document.getElementById(`cell-${r}-${c}`);
    cellEl.classList.add('revealed');

    if (board[r][c] === 'M') {
        cellEl.classList.add('mine');
        cellEl.innerText = '💣';
        gameOver(false);
    } else if (board[r][c] > 0) {
        cellEl.innerText = board[r][c];
        cellEl.classList.add(`color-${board[r][c]}`);
    } else {
        for (let i = -1; i <= 1; i++)
            for (let j = -1; j <= 1; j++)
                revealCell(r + i, c + j);
    }
}

function toggleFlag(r, c) {
    if (revealed[r][c]) return;
    if (flagged[r][c]) {
        flagged[r][c] = false;
        totalFlags--;
    } else {
        flagged[r][c] = true;
        totalFlags++;
    }
    updateStats();
}

// Functions to update user interface.
function updateUI() {
    for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
            const el = document.getElementById(`cell-${r}-${c}`);
            if      (flagged[r][c] && !revealed[r][c]) el.innerText = '🚩';
            else if (!flagged[r][c] && !revealed[r][c]) el.innerText = '';
        }
}

function updateStats() {
    document.getElementById('minesLeftCounter').innerText = MINES - totalFlags;
}

function setStatus(text, color = "#ecf0f1") {
    const el = document.getElementById('status');
    el.innerText   = text;
    el.style.color = color;
}

// Handles win/loss conditions and game over procedures.
function checkWin() {
    for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++)
            if (!revealed[r][c] && board[r][c] !== 'M') return;
    gameOver(true);
}

function gameOver(win) {
    isGameOver = true;
    document.getElementById('agentBtn').disabled = true;
    const isAgent = getMode() === 'agent';
    if (win) {
        setStatus(isAgent ? "VICTORY! Agent cleared the board." : "VICTORY! You cleared the board.", "#2ecc71");
    } else {
        setStatus(isAgent ? "Game Over. The agent failed. " : "Game Over. Better luck next time.", "#e74c3c");
        minesList.forEach(m => {
            const el = document.getElementById(`cell-${m.r}-${m.c}`);
            if (!flagged[m.r][m.c]) {
                el.classList.add('revealed', 'mine');
                el.innerText = '💣';
            }
        });
    }
}

// Bootstrap
window.onload = () => {
    ['inputRows', 'inputCols', 'inputMines'].forEach(id =>
        document.getElementById(id).addEventListener('input', validateSettings)
    );
    onModeChange();  
    applySettings();
};