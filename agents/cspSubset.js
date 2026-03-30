// CSP + Subset - Runs CSP Basic first, then adds pairwise subset deduction.
//
// If constraint A's cells is a subset of constraint B's cells:
//  The difference region (B - A) contains exactly (B.mines - A.mines) mines.
//  If diff.mines == |diff|  -> flag every cell in the difference.
//  If diff.mines == 0       -> reveal every cell in the difference.
//
// Catches patterns like 1-2-1 that single-cell CSP cannot resolve.

function getCSPSubsetAction(view) {
    if (view.isFirstMove) return firstMoveAction(view);

    // Basic rules
    const basic = getCSPBasicAction(view);
    if (basic.type !== 'stuck') return basic;

    // Pairwise subset
    const constraints = buildConstraints(view);
    for (const A of constraints) {
        for (const B of constraints) {
            if (A === B || A.cells.size >= B.cells.size) continue;
            if (![...A.cells].every(k => B.cells.has(k))) continue;

            const diff      = [...B.cells].filter(k => !A.cells.has(k));
            const diffMines = B.mines - A.mines;

            if (diffMines < 0 || diffMines > diff.length) continue;

            if (diffMines === diff.length && diff.length > 0) {
                const { r, c } = parseKey(diff[0]);
                return {
                    type:   'flag',
                    r, c,
                    reason: "CSP+Subset - flagged a mine found by constraint subtraction.",
                };
            }
            if (diffMines === 0 && diff.length > 0) {
                const { r, c } = parseKey(diff[0]);
                return {
                    type:   'reveal',
                    r, c,
                    reason: "CSP+Subset - revealed a safe cell found by constraint subtraction.",
                };
            }
        }
    }

    return { type: 'stuck' };
}