import { Cell, Move } from './interfaces';
import { getMaskForNumber, getInvertedMask, getBlockCoordinates, isGridComplete, copyGrid } from './sudoku-utils';

/**
 * LogicalSolver attempts to solve Sudoku puzzles using only logical deduction techniques.
 * It extracts the solving logic from the hint system and provides a formal API.
 */
export class LogicalSolver {
    private grid: Cell[][];

    constructor(grid: Cell[][]) {
        this.grid = copyGrid(grid);
    }

    /**
     * Finds all naked singles: cells where a row, column, or block has only one empty cell.
     * Priority 1 technique.
     */
    findNakedSingles(): Move[] {
        const moves: Move[] = [];

        // Check all rows
        for (let row = 0; row < 6; row++) {
            const rowCells = [];
            for (let col = 0; col < 6; col++) {
                rowCells.push({ row, col });
            }
            const move = this.checkUnitForSingleEmpty(rowCells);
            if (move) moves.push(move);
        }

        // Check all columns
        for (let col = 0; col < 6; col++) {
            const colCells = [];
            for (let row = 0; row < 6; row++) {
                colCells.push({ row, col });
            }
            const move = this.checkUnitForSingleEmpty(colCells);
            if (move) moves.push(move);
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
                if (move) moves.push(move);
            }
        }

        return moves;
    }

    /**
     * Finds all hidden singles: numbers that can only go in one position within a region.
     * Priority 2 technique.
     */
    findHiddenSingles(): Move[] {
        const moves: Move[] = [];

        for (let num = 1; num <= 6; num++) {
            const mask = getMaskForNumber(this.grid, num);
            const invertedMask = getInvertedMask(mask, this.grid);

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
    findCellEliminationMoves(): Move[] {
        const moves: Move[] = [];

        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 6; col++) {
                if (this.grid[row][col].value === 0) {
                    const validNumbers: number[] = [];
                    for (let num = 1; num <= 6; num++) {
                        const mask = getMaskForNumber(this.grid, num);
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
    findNextLogicalMove(): Move | null {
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
    solveLogically(): { solved: boolean; moves: Move[] } {
        const moves: Move[] = [];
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
            if (isGridComplete(this.grid)) {
                return { solved: true, moves };
            }
        }

        // Check if we successfully solved it
        const solved = isGridComplete(this.grid);
        return { solved, moves };
    }

    /**
     * Helper method: checks if a unit (row/column/block) has exactly one empty cell.
     * Returns the move if found, null otherwise.
     */
    private checkUnitForSingleEmpty(unit: { row: number; col: number }[]): Move | null {
        const emptyCells = unit.filter(cell => this.grid[cell.row][cell.col].value === 0);
        if (emptyCells.length === 1) {
            const emptyCell = emptyCells[0];
            const usedValues = new Set<number>();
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
    getGrid(): Cell[][] {
        return copyGrid(this.grid);
    }
}
