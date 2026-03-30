// CSP Basic - Single-cell deduction only. For each numbered revealed cell:
//  Rule 1 - hidden neighbours == mines left -> flag all of them.
//  Rule 2 - mines left == 0                 -> reveal all of them.

function getCSPBasicAction(view) {
    if (view.isFirstMove) return firstMoveAction(view);

    const { rows, cols, board, revealed } = view;
    for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
            if (!revealed[r][c] || board[r][c] <= 0) continue;
            const { hidden, flags } = getNeighbours(view, r, c);
            const minesLeft = board[r][c] - flags.length;

            if (minesLeft === hidden.length && hidden.length > 0)
                return {
                    type:   'flag',
                    r:      hidden[0].r,
                    c:      hidden[0].c,
                    reason: "CSP Basic - Rule 1: flagged a guaranteed mine.",
                };

            if (minesLeft === 0 && hidden.length > 0)
                return {
                    type:   'reveal',
                    r:      hidden[0].r,
                    c:      hidden[0].c,
                    reason: "CSP Basic - Rule 2: revealed a guaranteed safe cell.",
                };
        }

    return { type: 'stuck' };
}