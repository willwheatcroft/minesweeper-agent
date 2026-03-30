// Probabilistic
// Runs CSP+Subset first. If stuck, estimates mine probability for each
// unrevealed cell and picks the least likely to be a mine.
//
// Frontier cells: assigned highest probability from adjacent constraints.
// Deep-unknown cells: share a global mine-density estimate.

function getProbabilisticAction(view) {
    if (view.isFirstMove) return firstMoveAction(view);

    // CSP+Subset
    const subset = getCSPSubsetAction(view);
    if (subset.type !== 'stuck') return subset;

    const { rows, cols, revealed, flagged, mines, totalFlags } = view;

    // Collect all hidden unflagged cells
    const allHidden = [];
    for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
            if (!revealed[r][c] && !flagged[r][c])
                allHidden.push({ r, c });

    if (allHidden.length === 0) return { type: 'stuck' };

    // Assign frontier probabilities from constraints
    const constraints  = buildConstraints(view);
    const probMap      = new Map();
    const frontierKeys = new Set();

    for (const { cells, mines: m } of constraints) {
        const p = m / cells.size;
        for (const key of cells) {
            frontierKeys.add(key);
            if (!probMap.has(key) || probMap.get(key) < p)
                probMap.set(key, p);
        }
    }

    // Deep-unknown global density estimate
    const deepUnknown = allHidden.filter(({ r, c }) => !frontierKeys.has('${r},${c}'));
    const expectedFrontierMines = [...probMap.values()].reduce((a, b) => a + b, 0);
    const globalProb = deepUnknown.length > 0
        ? Math.max(0, (mines - totalFlags - expectedFrontierMines) / deepUnknown.length)
        : Infinity;

    // Safest frontier cell
    let bestKey = null, bestProb = Infinity;
    for (const [key, p] of probMap.entries())
        if (p < bestProb) { bestProb = p; bestKey = key; }

    // Pick whichever option has lower risk
    if (deepUnknown.length > 0 && globalProb <= bestProb) {
        const guess = deepUnknown[Math.floor(Math.random() * deepUnknown.length)];
        return {
            type:   'reveal',
            r:      guess.r,
            c:      guess.c,
            reason: "Probabilistic - guessing in unexplored area (risk: ${(globalProb * 100).toFixed(1)}%).",
        };
    }
    if (bestKey) {
        const { r, c } = parseKey(bestKey);
        return {
            type:   'reveal',
            r, c,
            reason: "Probabilistic - safest frontier guess (risk: ${(bestProb * 100).toFixed(1)}%).",
        };
    }

    return { type: 'stuck' };
}