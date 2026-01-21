define("interfaces", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
});
define("sudoku-utils", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.isValidPlacement = isValidPlacement;
    exports.getBlockCoordinates = getBlockCoordinates;
    exports.getMaskForNumber = getMaskForNumber;
    exports.getInvertedMask = getInvertedMask;
    exports.convertToSudokuGrid = convertToSudokuGrid;
    exports.convertFromSudokuGrid = convertFromSudokuGrid;
    exports.isGridComplete = isGridComplete;
    exports.copyGrid = copyGrid;
    /**
     * Validates if a number can be placed at a specific position on the grid
     * without violating Sudoku rules (row, column, and 2x3 block constraints).
     */
    function isValidPlacement(grid, row, col, num) {
        // Check row
        for (let c = 0; c < 6; c++) {
            if (grid[row][c] === num)
                return false;
        }
        // Check column
        for (let r = 0; r < 6; r++) {
            if (grid[r][col] === num)
                return false;
        }
        // Check 2x3 block
        const { startRow, startCol } = getBlockCoordinates(row, col);
        for (let r = startRow; r < startRow + 2; r++) {
            for (let c = startCol; c < startCol + 3; c++) {
                if (grid[r][c] === num)
                    return false;
            }
        }
        return true;
    }
    /**
     * Calculates the starting coordinates of the 2x3 block containing the given cell.
     * For 6x6 Sudoku: blocks are 2 rows tall and 3 columns wide.
     */
    function getBlockCoordinates(row, col) {
        const blockRow = Math.floor(row / 2);
        const blockCol = Math.floor(col / 3);
        return {
            startRow: blockRow * 2,
            startCol: blockCol * 3
        };
    }
    /**
     * Creates a mask (set of cell keys) where a given number CANNOT be placed.
     * The mask includes all cells in rows, columns, and blocks where the number already exists.
     */
    function getMaskForNumber(grid, num) {
        const mask = new Set();
        // For each existing instance of this number
        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 6; col++) {
                if (grid[row][col].value === num) {
                    // Mask the entire row
                    for (let c = 0; c < 6; c++) {
                        mask.add(`${row}-${c}`);
                    }
                    // Mask the entire column
                    for (let r = 0; r < 6; r++) {
                        mask.add(`${r}-${col}`);
                    }
                    // Mask the entire 2x3 block
                    const { startRow, startCol } = getBlockCoordinates(row, col);
                    for (let r = startRow; r < startRow + 2; r++) {
                        for (let c = startCol; c < startCol + 3; c++) {
                            mask.add(`${r}-${c}`);
                        }
                    }
                }
            }
        }
        return mask;
    }
    /**
     * Inverts a mask to find valid empty positions.
     * Returns a set of cell keys where the number CAN be placed (empty cells not in the mask).
     */
    function getInvertedMask(mask, grid) {
        const inverted = new Set();
        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 6; col++) {
                const key = `${row}-${col}`;
                if (!mask.has(key) && grid[row][col].value === 0) {
                    inverted.add(key);
                }
            }
        }
        return inverted;
    }
    /**
     * Converts a number grid (0 for empty, 1-6 for filled) to a Cell grid.
     */
    function convertToSudokuGrid(numberGrid) {
        return numberGrid.map(row => row.map(value => ({
            value,
            notes: new Set()
        })));
    }
    /**
     * Converts a Cell grid to a number grid.
     */
    function convertFromSudokuGrid(cellGrid) {
        return cellGrid.map(row => row.map(cell => cell.value));
    }
    /**
     * Checks if a Cell grid is completely filled (no zeros).
     */
    function isGridComplete(grid) {
        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 6; col++) {
                if (grid[row][col].value === 0)
                    return false;
            }
        }
        return true;
    }
    /**
     * Creates a deep copy of a Cell grid.
     */
    function copyGrid(grid) {
        return grid.map(row => row.map(cell => ({
            value: cell.value,
            notes: new Set(cell.notes)
        })));
    }
});
define("sudoku-solver", ["require", "exports", "sudoku-utils"], function (require, exports, sudoku_utils_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.LogicalSolver = void 0;
    /**
     * LogicalSolver attempts to solve Sudoku puzzles using only logical deduction techniques.
     * It extracts the solving logic from the hint system and provides a formal API.
     */
    class LogicalSolver {
        constructor(grid) {
            this.grid = (0, sudoku_utils_1.copyGrid)(grid);
        }
        /**
         * Finds all naked singles: cells where a row, column, or block has only one empty cell.
         * Priority 1 technique.
         */
        findNakedSingles() {
            const moves = [];
            // Check all rows
            for (let row = 0; row < 6; row++) {
                const rowCells = [];
                for (let col = 0; col < 6; col++) {
                    rowCells.push({ row, col });
                }
                const move = this.checkUnitForSingleEmpty(rowCells);
                if (move)
                    moves.push(move);
            }
            // Check all columns
            for (let col = 0; col < 6; col++) {
                const colCells = [];
                for (let row = 0; row < 6; row++) {
                    colCells.push({ row, col });
                }
                const move = this.checkUnitForSingleEmpty(colCells);
                if (move)
                    moves.push(move);
            }
            // Check all 2x3 blocks
            for (let blockRow = 0; blockRow < 3; blockRow++) {
                for (let blockCol = 0; blockCol < 2; blockCol++) {
                    const blockCells = [];
                    const startRow = blockRow * 2;
                    const startCol = blockCol * 3;
                    for (let r = startRow; r < startRow + 2; r++) {
                        for (let c = startCol; c < startCol + 3; c++) {
                            blockCells.push({ row: r, col: c });
                        }
                    }
                    const move = this.checkUnitForSingleEmpty(blockCells);
                    if (move)
                        moves.push(move);
                }
            }
            return moves;
        }
        /**
         * Finds all hidden singles: numbers that can only go in one position within a region.
         * Priority 2 technique.
         */
        findHiddenSingles() {
            const moves = [];
            for (let num = 1; num <= 6; num++) {
                const mask = (0, sudoku_utils_1.getMaskForNumber)(this.grid, num);
                const invertedMask = (0, sudoku_utils_1.getInvertedMask)(mask, this.grid);
                if (invertedMask.size === 1) {
                    const [key] = Array.from(invertedMask);
                    const [row, col] = key.split('-').map(Number);
                    moves.push({
                        row,
                        col,
                        value: num,
                        technique: 'hidden-single'
                    });
                }
            }
            return moves;
        }
        /**
         * Finds all cell elimination moves: cells where only one number is valid.
         * Priority 3 technique.
         */
        findCellEliminationMoves() {
            const moves = [];
            for (let row = 0; row < 6; row++) {
                for (let col = 0; col < 6; col++) {
                    if (this.grid[row][col].value === 0) {
                        const validNumbers = [];
                        for (let num = 1; num <= 6; num++) {
                            const mask = (0, sudoku_utils_1.getMaskForNumber)(this.grid, num);
                            const key = `${row}-${col}`;
                            if (!mask.has(key)) {
                                validNumbers.push(num);
                            }
                        }
                        if (validNumbers.length === 1) {
                            moves.push({
                                row,
                                col,
                                value: validNumbers[0],
                                technique: 'cell-elimination'
                            });
                        }
                    }
                }
            }
            return moves;
        }
        /**
         * Finds the next best logical move using priority-based strategy.
         * Returns null if no logical move is found.
         */
        findNextLogicalMove() {
            // Priority 1: Naked singles
            const nakedSingles = this.findNakedSingles();
            if (nakedSingles.length > 0) {
                return nakedSingles[0];
            }
            // Priority 2: Hidden singles
            const hiddenSingles = this.findHiddenSingles();
            if (hiddenSingles.length > 0) {
                return hiddenSingles[0];
            }
            // Priority 3: Cell elimination
            const cellElimination = this.findCellEliminationMoves();
            if (cellElimination.length > 0) {
                return cellElimination[0];
            }
            return null;
        }
        /**
         * Attempts to solve the entire puzzle using only logical deduction.
         * Returns whether the puzzle was solved and the sequence of moves.
         */
        solveLogically() {
            const moves = [];
            const maxIterations = 100; // Safety limit
            let iterations = 0;
            while (iterations < maxIterations) {
                iterations++;
                const move = this.findNextLogicalMove();
                if (!move) {
                    // No more logical moves found
                    break;
                }
                // Apply the move
                this.grid[move.row][move.col].value = move.value;
                moves.push(move);
                // Check if solved
                if ((0, sudoku_utils_1.isGridComplete)(this.grid)) {
                    return { solved: true, moves };
                }
            }
            // Check if we successfully solved it
            const solved = (0, sudoku_utils_1.isGridComplete)(this.grid);
            return { solved, moves };
        }
        /**
         * Helper method: checks if a unit (row/column/block) has exactly one empty cell.
         * Returns the move if found, null otherwise.
         */
        checkUnitForSingleEmpty(unit) {
            const emptyCells = unit.filter(cell => this.grid[cell.row][cell.col].value === 0);
            if (emptyCells.length === 1) {
                const emptyCell = emptyCells[0];
                const usedValues = new Set();
                for (const cell of unit) {
                    if (this.grid[cell.row][cell.col].value !== 0) {
                        usedValues.add(this.grid[cell.row][cell.col].value);
                    }
                }
                for (let num = 1; num <= 6; num++) {
                    if (!usedValues.has(num)) {
                        return {
                            row: emptyCell.row,
                            col: emptyCell.col,
                            value: num,
                            technique: 'naked-single'
                        };
                    }
                }
            }
            return null;
        }
        /**
         * Returns a copy of the current grid state.
         */
        getGrid() {
            return (0, sudoku_utils_1.copyGrid)(this.grid);
        }
    }
    exports.LogicalSolver = LogicalSolver;
});
define("sudoku-generator", ["require", "exports", "sudoku-utils", "sudoku-solver"], function (require, exports, sudoku_utils_2, sudoku_solver_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SudokuGenerator = void 0;
    /**
     * Sudoku puzzle generator using backtracking with logical solvability validation.
     * Generates complete 6x6 Sudoku grids and removes clues strategically while ensuring
     * unique solutions and logical solvability.
     */
    class SudokuGenerator {
        /**
         * Creates a new SudokuGenerator.
         * @param randomFn Optional random number generator function. If not provided, uses Math.random()
         */
        constructor(randomFn) {
            this.random = randomFn || Math.random;
        }
        /**
         * Generates a complete, valid Sudoku puzzle with the specified minimum number of clues.
         * The generated puzzle is guaranteed to have a unique solution and be solvable using
         * only logical deduction (no guessing required).
         *
         * @param minClues Minimum number of given clues (default: 12)
         * @returns Object containing the puzzle (with zeros for empty cells) and complete solution
         */
        generatePuzzle(minClues = 12) {
            const solution = this.generateCompleteSolution();
            const puzzle = this.createPuzzleWithLogic(solution, minClues);
            return { puzzle, solution };
        }
        /**
         * Generates a complete 6x6 Sudoku solution using backtracking.
         * Randomly shuffles numbers to ensure variety across generated puzzles.
         *
         * @returns Complete 6x6 grid filled with valid Sudoku solution
         */
        generateCompleteSolution() {
            const grid = Array(6).fill(0).map(() => Array(6).fill(0));
            const fillGrid = (pos) => {
                if (pos === 36)
                    return true; // All 36 cells filled
                const row = Math.floor(pos / 6);
                const col = pos % 6;
                // Shuffle numbers for randomness
                const numbers = this.shuffled([1, 2, 3, 4, 5, 6]);
                for (const num of numbers) {
                    if ((0, sudoku_utils_2.isValidPlacement)(grid, row, col, num)) {
                        grid[row][col] = num;
                        if (fillGrid(pos + 1))
                            return true;
                        grid[row][col] = 0; // Backtrack
                    }
                }
                return false;
            };
            fillGrid(0);
            return grid;
        }
        /**
         * Validates that a puzzle has exactly one unique solution.
         * Uses backtracking to count all possible solutions, stopping early if more than one is found.
         *
         * @param puzzle The puzzle grid to validate
         * @returns True if puzzle has exactly one solution, false otherwise
         */
        hasUniqueSolution(puzzle) {
            let solutionCount = 0;
            const countSolutions = (grid, pos) => {
                if (solutionCount > 1)
                    return; // Early exit - already found multiple solutions
                if (pos === 36) {
                    solutionCount++;
                    return;
                }
                const row = Math.floor(pos / 6);
                const col = pos % 6;
                if (grid[row][col] !== 0) {
                    // Cell already filled, move to next
                    countSolutions(grid, pos + 1);
                    return;
                }
                // Try each number 1-6
                for (let num = 1; num <= 6; num++) {
                    if ((0, sudoku_utils_2.isValidPlacement)(grid, row, col, num)) {
                        grid[row][col] = num;
                        countSolutions(grid, pos + 1);
                        grid[row][col] = 0; // Backtrack
                    }
                }
            };
            const gridCopy = puzzle.map(row => [...row]);
            countSolutions(gridCopy, 0);
            return solutionCount === 1;
        }
        /**
         * Creates a puzzle from a complete solution by strategically removing clues.
         * Each clue removal is validated to ensure:
         * 1. The puzzle still has a unique solution
         * 2. The puzzle remains solvable using only logical techniques
         *
         * @param solution Complete Sudoku grid
         * @param minClues Minimum number of clues to retain
         * @returns Puzzle grid with some cells removed (set to 0)
         */
        createPuzzleWithLogic(solution, minClues) {
            const puzzle = solution.map(row => [...row]);
            const allPositions = this.getAllPositions();
            const shuffledPositions = this.shuffled(allPositions);
            let cluesRemaining = 36;
            for (const [row, col] of shuffledPositions) {
                if (cluesRemaining <= minClues)
                    break;
                const originalValue = puzzle[row][col];
                puzzle[row][col] = 0; // Try removing this clue
                // Validation 1: Check if puzzle still has unique solution
                if (!this.hasUniqueSolution(puzzle)) {
                    puzzle[row][col] = originalValue; // Restore - removal breaks uniqueness
                    continue;
                }
                // Validation 2: Check if puzzle is logically solvable
                const cellGrid = (0, sudoku_utils_2.convertToSudokuGrid)(puzzle);
                const solver = new sudoku_solver_1.LogicalSolver(cellGrid);
                const result = solver.solveLogically();
                if (!result.solved) {
                    puzzle[row][col] = originalValue; // Restore - removal makes it illogical
                    continue;
                }
                // Both validations passed - keep the clue removed
                cluesRemaining--;
            }
            return puzzle;
        }
        /**
         * Generates all cell positions (row, col) for the 6x6 grid.
         */
        getAllPositions() {
            const positions = [];
            for (let row = 0; row < 6; row++) {
                for (let col = 0; col < 6; col++) {
                    positions.push([row, col]);
                }
            }
            return positions;
        }
        /**
         * Fisher-Yates shuffle algorithm for randomizing arrays.
         */
        shuffled(array) {
            const shuffled = [...array];
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(this.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            return shuffled;
        }
    }
    exports.SudokuGenerator = SudokuGenerator;
});
define("seeded-rng", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.mulberry32 = mulberry32;
    exports.dateToSeed = dateToSeed;
    exports.getTodayISO = getTodayISO;
    /**
     * Mulberry32 - A simple, fast 32-bit PRNG
     * Returns a function that generates random numbers in [0, 1)
     */
    function mulberry32(seed) {
        let state = seed;
        return function () {
            let t = state += 0x6D2B79F5;
            t = Math.imul(t ^ t >>> 15, t | 1);
            t ^= t + Math.imul(t ^ t >>> 7, t | 61);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    /**
     * Convert ISO date string (YYYY-MM-DD) to a numeric seed
     */
    function dateToSeed(dateStr) {
        const parts = dateStr.split('-');
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10);
        const day = parseInt(parts[2], 10);
        // Combine: YYYYMMDD as a single integer
        return year * 10000 + month * 100 + day;
    }
    /**
     * Get today's date in ISO format (YYYY-MM-DD)
     */
    function getTodayISO() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
});
define("sudoku", ["require", "exports", "commands", "sudoku-generator", "sudoku-solver", "sudoku-utils", "seeded-rng"], function (require, exports, commands_1, sudoku_generator_1, sudoku_solver_2, sudoku_utils_3, seeded_rng_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Sudoku = void 0;
    class Sudoku {
        constructor(seed, initialState, initialNotes) {
            this.selectedCell = null;
            this.pencilMode = false;
            this.errorCells = new Set();
            this.hintCell = null;
            this.highlightedCells = new Set();
            this.commandHistory = [];
            this.currentSeed = seed || (0, seeded_rng_1.getTodayISO)();
            const { grid, solution } = this.createInitialPuzzle(this.currentSeed);
            this.grid = grid;
            this.solution = solution;
            // Mark given cells from the generated puzzle BEFORE applying state
            this.givenCells = this.markGivenCells();
            // Apply state overrides if provided
            if (initialState) {
                this.applyStateOverride(initialState);
            }
            // Apply notes if provided
            if (initialNotes) {
                this.applyNotesOverride(initialNotes);
            }
            // Check for errors after state restoration
            this.checkForErrors();
            this.init();
        }
        createInitialPuzzle(seed) {
            // Generate seeded random function
            const numericSeed = (0, seeded_rng_1.dateToSeed)(seed);
            const randomFn = (0, seeded_rng_1.mulberry32)(numericSeed);
            // Generate puzzle with seeded RNG
            const generator = new sudoku_generator_1.SudokuGenerator(randomFn);
            const { puzzle, solution } = generator.generatePuzzle(12);
            // Convert puzzle to Cell grid
            const grid = puzzle.map(row => row.map(value => ({ value, notes: new Set() })));
            return { grid, solution };
            // Hard-coded puzzle for testing: 264100;100206;400000;001430;312560;540302
            /* const puzzle = [
                [2, 6, 4, 1, 0, 0],
                [1, 0, 0, 2, 0, 6],
                [4, 0, 0, 0, 0, 0],
                [0, 0, 1, 4, 3, 0],
                [3, 1, 2, 5, 6, 0],
                [5, 4, 0, 3, 0, 2]
            ];
    
            const grid = puzzle.map(row =>
                row.map(value => ({ value, notes: new Set<number>() }))
            );
    
            // Solution not needed for hint system as it uses masking logic
            const solution: number[][] = [];
    
            return { grid, solution };
            */
        }
        markGivenCells() {
            const given = new Set();
            for (let row = 0; row < 6; row++) {
                for (let col = 0; col < 6; col++) {
                    if (this.grid[row][col].value !== 0) {
                        given.add(`${row}-${col}`);
                    }
                }
            }
            return given;
        }
        setOnGridChangeCallback(callback) {
            this.onGridChange = callback;
        }
        getSeed() {
            return this.currentSeed;
        }
        getGrid() {
            return this.grid;
        }
        applyStateOverride(state) {
            for (let row = 0; row < 6; row++) {
                for (let col = 0; col < 6; col++) {
                    // Override the value (this will override even puzzle cells)
                    this.grid[row][col].value = state[row][col];
                }
            }
        }
        applyNotesOverride(notes) {
            for (let row = 0; row < 6; row++) {
                for (let col = 0; col < 6; col++) {
                    this.grid[row][col].notes = new Set(notes[row][col]);
                }
            }
        }
        init() {
            this.renderGrid();
            this.attachEventListeners();
            this.updateUndoButton();
        }
        renderGrid() {
            const gridElement = document.getElementById('sudoku-grid');
            if (!gridElement)
                return;
            gridElement.innerHTML = '';
            for (let row = 0; row < 6; row++) {
                for (let col = 0; col < 6; col++) {
                    const cellData = this.grid[row][col];
                    const cell = document.createElement('div');
                    cell.className = 'cell';
                    cell.dataset.row = row.toString();
                    cell.dataset.col = col.toString();
                    if (cellData.value !== 0) {
                        cell.textContent = cellData.value.toString();
                    }
                    else if (cellData.notes.size > 0) {
                        const notesContainer = document.createElement('div');
                        notesContainer.className = 'cell-notes';
                        for (let i = 1; i <= 6; i++) {
                            const noteSpan = document.createElement('span');
                            noteSpan.className = 'cell-note';
                            if (cellData.notes.has(i)) {
                                noteSpan.textContent = i.toString();
                            }
                            notesContainer.appendChild(noteSpan);
                        }
                        cell.appendChild(notesContainer);
                    }
                    if (this.givenCells.has(`${row}-${col}`)) {
                        cell.classList.add('given');
                    }
                    if (this.selectedCell && this.selectedCell.row === row && this.selectedCell.col === col) {
                        cell.classList.add('selected');
                    }
                    if (this.errorCells.has(`${row}-${col}`)) {
                        cell.classList.add('error');
                        if (!this.givenCells.has(`${row}-${col}`)) {
                            cell.classList.add('user-error');
                        }
                    }
                    if (this.hintCell && this.hintCell.row === row && this.hintCell.col === col) {
                        cell.classList.add('hint');
                    }
                    const cellKey = `${row}-${col}`;
                    if (this.hintCell && this.highlightedCells.size > 0 && !this.highlightedCells.has(cellKey)) {
                        cell.classList.add('dimmed');
                    }
                    cell.addEventListener('click', () => this.selectCell(row, col));
                    gridElement.appendChild(cell);
                }
            }
        }
        selectCell(row, col) {
            if (this.hintCell && this.hintCell.row !== row && this.hintCell.col !== col) {
                this.hideHint();
            }
            if (this.givenCells.has(`${row}-${col}`)) {
                this.renderGrid();
                return;
            }
            this.selectedCell = { row, col };
            this.renderGrid();
        }
        attachEventListeners() {
            const numberButtons = document.querySelectorAll('.number-btn');
            numberButtons.forEach(button => {
                button.addEventListener('click', () => {
                    const number = parseInt(button.dataset.number || '0');
                    this.fillCell(number);
                });
            });
            const pencilToggle = document.getElementById('pencil-toggle');
            if (pencilToggle) {
                pencilToggle.addEventListener('click', () => {
                    this.pencilMode = !this.pencilMode;
                    pencilToggle.classList.toggle('active', this.pencilMode);
                });
            }
            const clearBtn = document.getElementById('clear-btn');
            if (clearBtn) {
                clearBtn.addEventListener('click', () => {
                    this.clearCell();
                });
            }
            const hintBtn = document.getElementById('hint-btn');
            if (hintBtn) {
                hintBtn.addEventListener('click', () => {
                    this.showHint();
                });
            }
            const hintClose = document.getElementById('hint-close');
            if (hintClose) {
                hintClose.addEventListener('click', () => {
                    this.hideHint();
                });
            }
            const undoBtn = document.getElementById('undo-btn');
            if (undoBtn) {
                undoBtn.addEventListener('click', () => {
                    this.undo();
                });
            }
            // Keyboard input for numbers and navigation
            document.addEventListener('keydown', (event) => {
                const key = event.key;
                // Number input
                if (this.selectedCell && key >= '1' && key <= '6') {
                    const number = parseInt(key);
                    this.fillCell(number);
                    event.preventDefault();
                    return;
                }
                // Backspace to clear cell
                if (this.selectedCell && (key === 'Backspace' || key === 'Delete')) {
                    this.clearCell();
                    event.preventDefault();
                    return;
                }
                // Arrow key navigation
                if (this.selectedCell) {
                    let newRow = this.selectedCell.row;
                    let newCol = this.selectedCell.col;
                    let found = false;
                    switch (key) {
                        case 'ArrowUp':
                            for (let r = newRow - 1; r >= 0; r--) {
                                if (!this.givenCells.has(`${r}-${newCol}`)) {
                                    newRow = r;
                                    found = true;
                                    break;
                                }
                            }
                            event.preventDefault();
                            break;
                        case 'ArrowDown':
                            for (let r = newRow + 1; r <= 5; r++) {
                                if (!this.givenCells.has(`${r}-${newCol}`)) {
                                    newRow = r;
                                    found = true;
                                    break;
                                }
                            }
                            event.preventDefault();
                            break;
                        case 'ArrowLeft':
                            for (let c = newCol - 1; c >= 0; c--) {
                                if (!this.givenCells.has(`${newRow}-${c}`)) {
                                    newCol = c;
                                    found = true;
                                    break;
                                }
                            }
                            event.preventDefault();
                            break;
                        case 'ArrowRight':
                            for (let c = newCol + 1; c <= 5; c++) {
                                if (!this.givenCells.has(`${newRow}-${c}`)) {
                                    newCol = c;
                                    found = true;
                                    break;
                                }
                            }
                            event.preventDefault();
                            break;
                        default:
                            return;
                    }
                    if (found && (newRow !== this.selectedCell.row || newCol !== this.selectedCell.col)) {
                        this.selectedCell = { row: newRow, col: newCol };
                        this.renderGrid();
                    }
                }
            });
        }
        checkForErrors() {
            this.errorCells.clear();
            for (let row = 0; row < 6; row++) {
                for (let col = 0; col < 6; col++) {
                    const value = this.grid[row][col].value;
                    if (value === 0)
                        continue;
                    // Check row conflicts
                    for (let c = 0; c < 6; c++) {
                        if (c !== col && this.grid[row][c].value === value) {
                            this.errorCells.add(`${row}-${col}`);
                            this.errorCells.add(`${row}-${c}`);
                        }
                    }
                    // Check column conflicts
                    for (let r = 0; r < 6; r++) {
                        if (r !== row && this.grid[r][col].value === value) {
                            this.errorCells.add(`${row}-${col}`);
                            this.errorCells.add(`${r}-${col}`);
                        }
                    }
                    // Check block conflicts
                    const { startRow, startCol } = (0, sudoku_utils_3.getBlockCoordinates)(row, col);
                    for (let r = startRow; r < startRow + 2; r++) {
                        for (let c = startCol; c < startCol + 3; c++) {
                            if ((r !== row || c !== col) && this.grid[r][c].value === value) {
                                this.errorCells.add(`${row}-${col}`);
                                this.errorCells.add(`${r}-${c}`);
                            }
                        }
                    }
                }
            }
        }
        // Helper methods for command pattern
        setCellValue(row, col, value) {
            this.grid[row][col].value = value;
        }
        setCellNotes(row, col, notes) {
            this.grid[row][col].notes = new Set(notes);
        }
        clearCellNotes(row, col) {
            this.grid[row][col].notes.clear();
        }
        addCellNote(row, col, note) {
            this.grid[row][col].notes.add(note);
        }
        removeCellNote(row, col, note) {
            this.grid[row][col].notes.delete(note);
        }
        updateUndoButton() {
            const undoBtn = document.getElementById('undo-btn');
            if (undoBtn) {
                undoBtn.disabled = this.commandHistory.length === 0;
            }
        }
        executeCommand(command) {
            command.execute();
            this.commandHistory.push(command);
            this.hideHint();
            this.checkForErrors();
            this.renderGrid();
            this.updateUndoButton();
            // Notify listeners of grid change
            if (this.onGridChange) {
                this.onGridChange();
            }
        }
        undo() {
            if (this.commandHistory.length > 0) {
                const command = this.commandHistory.pop();
                command.undo();
                this.hideHint();
                this.checkForErrors();
                this.renderGrid();
                this.updateUndoButton();
                // Notify listeners of grid change
                if (this.onGridChange) {
                    this.onGridChange();
                }
            }
        }
        fillCell(number) {
            if (!this.selectedCell) {
                return;
            }
            const { row, col } = this.selectedCell;
            if (this.givenCells.has(`${row}-${col}`)) {
                return;
            }
            const cell = this.grid[row][col];
            if (this.pencilMode) {
                // Only add command if cell has no value (can't add notes to filled cells)
                if (cell.value === 0) {
                    const wasAdding = !cell.notes.has(number);
                    const command = new commands_1.ToggleNoteCommand(this, row, col, number, wasAdding);
                    this.executeCommand(command);
                }
            }
            else {
                // Only add command if value is actually changing or notes are being cleared
                if (cell.value !== number || cell.notes.size > 0) {
                    const oldValue = cell.value;
                    const oldNotes = new Set(cell.notes);
                    const command = new commands_1.FillCellCommand(this, row, col, number, oldValue, oldNotes);
                    this.executeCommand(command);
                }
            }
        }
        clearCell() {
            if (!this.selectedCell) {
                return;
            }
            const { row, col } = this.selectedCell;
            if (this.givenCells.has(`${row}-${col}`)) {
                return;
            }
            const cell = this.grid[row][col];
            // Only add command if there's actually something to clear
            if (cell.value !== 0 || cell.notes.size > 0) {
                const oldValue = cell.value;
                const oldNotes = new Set(cell.notes);
                const command = new commands_1.ClearCellCommand(this, row, col, oldValue, oldNotes);
                this.executeCommand(command);
            }
        }
        hideHint() {
            this.hintCell = null;
            this.highlightedCells.clear();
            const hintMessage = document.getElementById('hint-message');
            const hintText = document.getElementById('hint-text');
            if (hintMessage) {
                hintMessage.classList.remove('visible');
            }
            if (hintText) {
                hintText.textContent = '';
            }
            this.renderGrid();
        }
        showHint() {
            this.hideHint();
            const pencilToggle = document.getElementById('pencil-toggle');
            if (pencilToggle) {
                this.pencilMode = false;
                pencilToggle.classList.toggle('active', this.pencilMode);
            }
            // Use LogicalSolver to find the next move
            const solver = new sudoku_solver_2.LogicalSolver(this.grid);
            const move = solver.findNextLogicalMove();
            if (!move) {
                // No hints available
                const hintMessage = document.getElementById('hint-message');
                const hintText = document.getElementById('hint-text');
                if (hintMessage && hintText) {
                    hintText.textContent = 'No more hints available! The puzzle is complete.';
                    hintMessage.classList.add('visible');
                }
                this.renderGrid();
                return;
            }
            // Apply highlighting based on technique
            const { row, col, value, technique } = move;
            const key = `${row}-${col}`;
            if (technique === 'naked-single') {
                // Find which unit (row/column/block) has only one empty cell and highlight it
                const rowCells = Array.from({ length: 6 }, (_, c) => ({ row, col: c }));
                const colCells = Array.from({ length: 6 }, (_, r) => ({ row: r, col }));
                const { startRow, startCol } = (0, sudoku_utils_3.getBlockCoordinates)(row, col);
                const blockCells = [];
                for (let r = startRow; r < startRow + 2; r++) {
                    for (let c = startCol; c < startCol + 3; c++) {
                        blockCells.push({ row: r, col: c });
                    }
                }
                // Determine which unit has only one empty cell
                const rowEmpty = rowCells.filter(c => this.grid[c.row][c.col].value === 0);
                const colEmpty = colCells.filter(c => this.grid[c.row][c.col].value === 0);
                const blockEmpty = blockCells.filter(c => this.grid[c.row][c.col].value === 0);
                if (rowEmpty.length === 1) {
                    rowCells.forEach(c => this.highlightedCells.add(`${c.row}-${c.col}`));
                    this.displayHint(row, col, value, 'row');
                }
                else if (colEmpty.length === 1) {
                    colCells.forEach(c => this.highlightedCells.add(`${c.row}-${c.col}`));
                    this.displayHint(row, col, value, 'column');
                }
                else if (blockEmpty.length === 1) {
                    blockCells.forEach(c => this.highlightedCells.add(`${c.row}-${c.col}`));
                    this.displayHint(row, col, value, 'block');
                }
            }
            else if (technique === 'hidden-single') {
                // Highlight all cells with this number and the target cell
                for (let r = 0; r < 6; r++) {
                    for (let c = 0; c < 6; c++) {
                        if (this.grid[r][c].value === value) {
                            this.highlightedCells.add(`${r}-${c}`);
                        }
                    }
                }
                this.highlightedCells.add(key);
                this.displayHint(row, col, value, 'number-placement');
            }
            else if (technique === 'cell-elimination') {
                // Highlight just the target cell
                this.highlightedCells.add(key);
                this.displayHint(row, col, value, 'cell-elimination');
            }
        }
        displayHint(row, col, value, hintType) {
            this.hintCell = { row, col };
            const hintMessage = document.getElementById('hint-message');
            const hintText = document.getElementById('hint-text');
            if (hintMessage && hintText) {
                let message = '';
                switch (hintType) {
                    case 'row':
                    case 'column':
                    case 'block':
                        message = `There is only one empty cell in this ${hintType}. <strong>${value}</strong> is the only number remaining.`;
                        break;
                    case 'number-placement':
                        message = `The number <strong>${value}</strong> can only go in one position in its region.`;
                        break;
                    case 'cell-elimination':
                        message = `This cell can only contain the number <strong>${value}</strong>.`;
                        break;
                    case 'general':
                        message = `Try placing <strong>${value}</strong> in the highlighted cell.`;
                        break;
                }
                hintText.innerHTML = message;
                hintMessage.classList.add('visible');
            }
            this.renderGrid();
        }
    }
    exports.Sudoku = Sudoku;
});
define("commands", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ClearCellCommand = exports.ToggleNoteCommand = exports.FillCellCommand = void 0;
    class FillCellCommand {
        constructor(sudoku, row, col, newValue, oldValue, oldNotes) {
            this.sudoku = sudoku;
            this.row = row;
            this.col = col;
            this.newValue = newValue;
            this.oldValue = oldValue;
            this.oldNotes = new Set(oldNotes);
        }
        execute() {
            this.sudoku.setCellValue(this.row, this.col, this.newValue);
            this.sudoku.clearCellNotes(this.row, this.col);
        }
        undo() {
            this.sudoku.setCellValue(this.row, this.col, this.oldValue);
            this.sudoku.setCellNotes(this.row, this.col, this.oldNotes);
        }
    }
    exports.FillCellCommand = FillCellCommand;
    class ToggleNoteCommand {
        constructor(sudoku, row, col, note, wasAdding) {
            this.sudoku = sudoku;
            this.row = row;
            this.col = col;
            this.note = note;
            this.wasAdding = wasAdding;
        }
        execute() {
            if (this.wasAdding) {
                this.sudoku.addCellNote(this.row, this.col, this.note);
            }
            else {
                this.sudoku.removeCellNote(this.row, this.col, this.note);
            }
        }
        undo() {
            if (this.wasAdding) {
                this.sudoku.removeCellNote(this.row, this.col, this.note);
            }
            else {
                this.sudoku.addCellNote(this.row, this.col, this.note);
            }
        }
    }
    exports.ToggleNoteCommand = ToggleNoteCommand;
    class ClearCellCommand {
        constructor(sudoku, row, col, oldValue, oldNotes) {
            this.sudoku = sudoku;
            this.row = row;
            this.col = col;
            this.oldValue = oldValue;
            this.oldNotes = new Set(oldNotes);
        }
        execute() {
            this.sudoku.setCellValue(this.row, this.col, 0);
            this.sudoku.clearCellNotes(this.row, this.col);
        }
        undo() {
            this.sudoku.setCellValue(this.row, this.col, this.oldValue);
            this.sudoku.setCellNotes(this.row, this.col, this.oldNotes);
        }
    }
    exports.ClearCellCommand = ClearCellCommand;
});
define("url-state-manager", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.encodeGridState = encodeGridState;
    exports.encodeNoteState = encodeNoteState;
    exports.decodeGridState = decodeGridState;
    exports.decodeNoteState = decodeNoteState;
    exports.parseURLParams = parseURLParams;
    exports.updateURL = updateURL;
    /**
     * Convert (row, col) position to block index and cell index within block
     */
    function positionToBlockCell(row, col) {
        const blockRow = Math.floor(row / 2); // 0, 1, or 2
        const blockCol = Math.floor(col / 3); // 0 or 1
        const blockIdx = blockRow * 2 + blockCol; // 0-5
        const localRow = row % 2; // 0 or 1
        const localCol = col % 3; // 0, 1, or 2
        const cellIdx = localRow * 3 + localCol; // 0-5
        return { blockIdx, cellIdx };
    }
    /**
     * Convert block index and cell index to (row, col) position
     */
    function blockCellToPosition(blockIdx, cellIdx) {
        const blockRow = Math.floor(blockIdx / 2); // 0, 1, or 2
        const blockCol = blockIdx % 2; // 0 or 1
        const localRow = Math.floor(cellIdx / 3); // 0 or 1
        const localCol = cellIdx % 3; // 0, 1, or 2
        const row = blockRow * 2 + localRow;
        const col = blockCol * 3 + localCol;
        return { row, col };
    }
    /**
     * Encode grid state as URL parameter
     * Format: 6 blocks separated by hyphens, each block has 6 digits
     */
    function encodeGridState(grid) {
        const blocks = [];
        for (let blockIdx = 0; blockIdx < 6; blockIdx++) {
            let blockStr = '';
            for (let cellIdx = 0; cellIdx < 6; cellIdx++) {
                const { row, col } = blockCellToPosition(blockIdx, cellIdx);
                blockStr += grid[row][col].value.toString();
            }
            blocks.push(blockStr);
        }
        return blocks.join('-');
    }
    /**
     * Encode note state as URL parameter
     * Format: 6 blocks separated by hyphens, cells within blocks separated by underscores
     * Each cell: "0" for no notes, or concatenated digits like "123"
     */
    function encodeNoteState(grid) {
        const blocks = [];
        for (let blockIdx = 0; blockIdx < 6; blockIdx++) {
            const cells = [];
            for (let cellIdx = 0; cellIdx < 6; cellIdx++) {
                const { row, col } = blockCellToPosition(blockIdx, cellIdx);
                const notes = grid[row][col].notes;
                if (notes.size === 0) {
                    cells.push('0');
                }
                else {
                    const sortedNotes = Array.from(notes).sort().join('');
                    cells.push(sortedNotes);
                }
            }
            blocks.push(cells.join('_'));
        }
        return blocks.join('-');
    }
    /**
     * Decode state parameter to grid values
     * Returns a 6x6 grid of numbers
     */
    function decodeGridState(stateStr) {
        const grid = Array(6).fill(0).map(() => Array(6).fill(0));
        const blocks = stateStr.split('-');
        if (blocks.length !== 6) {
            throw new Error('Invalid state format: expected 6 blocks');
        }
        for (let blockIdx = 0; blockIdx < 6; blockIdx++) {
            const blockStr = blocks[blockIdx];
            if (blockStr.length !== 6) {
                throw new Error(`Invalid block ${blockIdx}: expected 6 digits`);
            }
            for (let cellIdx = 0; cellIdx < 6; cellIdx++) {
                const value = parseInt(blockStr[cellIdx], 10);
                if (isNaN(value) || value < 0 || value > 6) {
                    throw new Error(`Invalid cell value: ${blockStr[cellIdx]}`);
                }
                const { row, col } = blockCellToPosition(blockIdx, cellIdx);
                grid[row][col] = value;
            }
        }
        return grid;
    }
    /**
     * Decode noteState parameter to notes grid
     * Returns a 6x6 grid of Set<number>
     */
    function decodeNoteState(noteStateStr) {
        const notes = Array(6).fill(0).map(() => Array(6).fill(0).map(() => new Set()));
        const blocks = noteStateStr.split('-');
        if (blocks.length !== 6) {
            throw new Error('Invalid noteState format: expected 6 blocks');
        }
        for (let blockIdx = 0; blockIdx < 6; blockIdx++) {
            const cells = blocks[blockIdx].split('_');
            if (cells.length !== 6) {
                throw new Error(`Invalid block ${blockIdx}: expected 6 cells`);
            }
            for (let cellIdx = 0; cellIdx < 6; cellIdx++) {
                const cellNotes = cells[cellIdx];
                if (cellNotes !== '0') {
                    for (const char of cellNotes) {
                        const note = parseInt(char, 10);
                        if (isNaN(note) || note < 1 || note > 6) {
                            throw new Error(`Invalid note value: ${char}`);
                        }
                        const { row, col } = blockCellToPosition(blockIdx, cellIdx);
                        notes[row][col].add(note);
                    }
                }
            }
        }
        return notes;
    }
    /**
     * Parse URL parameters
     */
    function parseURLParams() {
        const params = new URLSearchParams(window.location.search);
        return {
            seed: params.get('seed'),
            state: params.get('state'),
            noteState: params.get('noteState')
        };
    }
    /**
     * Update URL with current state (debounced, uses replaceState)
     */
    let updateTimeout = null;
    function updateURL(seed, state, noteState, debounceMs = 300) {
        if (updateTimeout !== null) {
            clearTimeout(updateTimeout);
        }
        updateTimeout = setTimeout(() => {
            const url = new URL(window.location.href);
            url.searchParams.set('seed', seed);
            url.searchParams.set('state', state);
            url.searchParams.set('noteState', noteState);
            // Use replaceState to avoid breaking back button
            window.history.replaceState({}, '', url.toString());
        }, debounceMs);
    }
});
define("main", ["require", "exports", "sudoku", "url-state-manager", "seeded-rng"], function (require, exports, sudoku_1, url_state_manager_1, seeded_rng_2) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function initGame() {
        // Parse URL parameters
        const { seed, state, noteState } = (0, url_state_manager_1.parseURLParams)();
        // Use seed from URL or default to today
        const effectiveSeed = seed || (0, seeded_rng_2.getTodayISO)();
        // Decode state if provided
        let initialState;
        let initialNotes;
        try {
            if (state) {
                initialState = (0, url_state_manager_1.decodeGridState)(state);
            }
            if (noteState) {
                initialNotes = (0, url_state_manager_1.decodeNoteState)(noteState);
            }
        }
        catch (error) {
            console.error('Error parsing URL state:', error);
            // Continue without state if parsing fails
        }
        // Initialize game
        const game = new sudoku_1.Sudoku(effectiveSeed, initialState, initialNotes);
        // Set up URL state sync
        game.setOnGridChangeCallback(() => {
            const currentGrid = game.getGrid();
            const currentState = (0, url_state_manager_1.encodeGridState)(currentGrid);
            const currentNoteState = (0, url_state_manager_1.encodeNoteState)(currentGrid);
            (0, url_state_manager_1.updateURL)(game.getSeed(), currentState, currentNoteState);
        });
        // Initialize URL with current state (if not already present)
        if (!state || !noteState) {
            const currentGrid = game.getGrid();
            const currentState = (0, url_state_manager_1.encodeGridState)(currentGrid);
            const currentNoteState = (0, url_state_manager_1.encodeNoteState)(currentGrid);
            (0, url_state_manager_1.updateURL)(effectiveSeed, currentState, currentNoteState, 0); // No debounce for initial
        }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initGame);
    }
    else {
        // DOM is already ready
        initGame();
    }
});
