// This is used by every agent file; agent.js is loaded first.

// Finds and Opens the center cell.
function firstMoveAction(view) {
    return {
        type:   'reveal',
        r:      Math.floor(view.rows / 2),
        c:      Math.floor(view.cols / 2),
        reason: "Agent opened the central cell to start safely.",
    };
}
 
// Returns an object containing hidden and flagged neighbours for a given cell.
function getNeighbours(view, r, c) {
    const { rows, cols, revealed, flagged } = view;
    const hidden = [], flags = [];
    for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
            if (i === 0 && j === 0) continue;
            const nr = r + i, nc = c + j;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            if      (flagged[nr][nc])   flags.push({ r: nr, c: nc });
            else if (!revealed[nr][nc]) hidden.push({ r: nr, c: nc });
        }
    return { hidden, flags };
}
 
// A list of constraints for revealed cells with unsatisfied mine counts.
function buildConstraints(view) {
    const { rows, cols, board, revealed, flagged } = view;
    const constraints = [];
    for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
            if (!revealed[r][c] || board[r][c] <= 0) continue;
            const { hidden, flags } = getNeighbours(view, r, c);
            if (hidden.length === 0) continue;
            constraints.push({
                cells: new Set(hidden.map(n => `${n.r},${n.c}`)),
                mines: board[r][c] - flags.length,
            });
        }
    return constraints;
}
 
function parseKey(key) {
    const [r, c] = key.split(',');
    return { r: parseInt(r), c: parseInt(c) };
}
 
// Agent Action Dispatcher:
// Receives a masked read-only board view and an agent type string.
// Returns an action object.
function getAgentAction(view, agentType) {
    switch (agentType) {
        case 'csp-subset':    return getCSPSubsetAction(view);
        case 'probabilistic': return getProbabilisticAction(view);
        case 'backtracking':  return getBacktrackingAction(view);
        case 'csp-basic':
        default:              return getCSPBasicAction(view);
    }
}