// Backtracking CSP
// This agent first runs CSP+Subset. If stuck, it performs a systematic search
// over all frontier cells (cells in at least one constraint).
//
// Algorithm:
// 1. Collect frontier cells and all active constraints.
// 2. Recursively assign each frontier cell as mine (1) or safe (0).
// 3. Prune branches violating constraints after each assignment.
// 4. Identify guaranteed safe/mine cells from valid assignments.
//
// Complexity: O(2^|frontier|) worst case, capped at MAX_FRONTIER.

const MAX_FRONTIER = 25;

function getBacktrackingAction(view) {
    if (view.isFirstMove) return firstMoveAction(view);

    // CSP+Subset
    const subset = getCSPSubsetAction(view);
    if (subset.type !== 'stuck') return subset;

    // Build constraints and collect unique frontier cell keys
    const constraints  = buildConstraints(view);
    const frontierKeys = [...new Set(constraints.flatMap(({ cells }) => [...cells]))];

    if (frontierKeys.length === 0) return { type: 'stuck' };

    // Guard against exponential blowup on large open frontiers
    if (frontierKeys.length > MAX_FRONTIER)
        return {
            type:   'stuck',
            reason: "Backtracking - frontier too large (${frontierKeys.length} cells); increase board coverage first.",
        };

    // Backtracking
    const assignment     = new Array(frontierKeys.length).fill(-1);
    const validAssignments = [];

    // Check all constraints for consistency given the current partial assignment.
    function isConsistent() {
        for (const { cells, mines } of constraints) {
            let mineCount = 0, unknownCount = 0;
            for (const key of cells) {
                const idx = frontierKeys.indexOf(key);
                if (idx === -1) continue;           // shouldn't happen
                if      (assignment[idx] === 1) mineCount++;
                else if (assignment[idx] === -1) unknownCount++;
            }
            if (mineCount > mines)                         return false; // too many mines
            if (mineCount + unknownCount < mines)          return false; // can't satisfy
        }
        return true;
    }

    // Check all constraints are fully and exactly satisfied.
    function isSatisfied() {
        for (const { cells, mines } of constraints) {
            let mineCount = 0;
            for (const key of cells) {
                const idx = frontierKeys.indexOf(key);
                if (idx !== -1 && assignment[idx] === 1) mineCount++;
            }
            if (mineCount !== mines) return false;
        }
        return true;
    }

    function backtrack(idx) {
        if (idx === frontierKeys.length) {
            if (isSatisfied()) validAssignments.push([...assignment]);
            return;
        }
        for (const val of [0, 1]) {
            assignment[idx] = val;
            if (isConsistent()) backtrack(idx + 1);
            assignment[idx] = -1;
        }
    }

    backtrack(0);

    if (validAssignments.length === 0) return { type: 'stuck' };

    // Read off guaranteed deductions
    for (let i = 0; i < frontierKeys.length; i++) {
        const isMineInAll = validAssignments.every(a => a[i] === 1);
        const isSafeInAll = validAssignments.every(a => a[i] === 0);

        if (isMineInAll) {
            const { r, c } = parseKey(frontierKeys[i]);
            return {
                type:   'flag',
                r, c,
                reason: "Backtracking - cell is a mine in all ${validAssignments.length} valid assignment(s).",
            };
        }
        if (isSafeInAll) {
            const { r, c } = parseKey(frontierKeys[i]);
            return {
                type:   'reveal',
                r, c,
                reason: "Backtracking - cell is safe in all ${validAssignments.length} valid assignment(s).",
            };
        }
    }

    return { type: 'stuck' };
}