import { Cell } from './interfaces';

/**
 * Validates if a number can be placed at a specific position on the grid
 * without violating Sudoku rules (row, column, and 2x3 block constraints).
 */
export function isValidPlacement(
    grid: number[][],
    row: number,
    col: number,
    num: number
): boolean {
    // Check row
    for (let c = 0; c < 6; c++) {
        if (grid[row][c] === num) return false;
    }

    // Check column
    for (let r = 0; r < 6; r++) {
        if (grid[r][col] === num) return false;
    }

    // Check 2x3 block
    const { startRow, startCol } = getBlockCoordinates(row, col);
    for (let r = startRow; r < startRow + 2; r++) {
        for (let c = startCol; c < startCol + 3; c++) {
            if (grid[r][c] === num) return false;
        }
    }

    return true;
}

/**
 * Calculates the starting coordinates of the 2x3 block containing the given cell.
 * For 6x6 Sudoku: blocks are 2 rows tall and 3 columns wide.
 */
export function getBlockCoordinates(
    row: number,
    col: number
): { startRow: number; startCol: number } {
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
export function getMaskForNumber(grid: Cell[][], num: number): Set<string> {
    const mask = new Set<string>();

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
export function getInvertedMask(mask: Set<string>, grid: Cell[][]): Set<string> {
    const inverted = new Set<string>();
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
export function convertToSudokuGrid(numberGrid: number[][]): Cell[][] {
    return numberGrid.map(row =>
        row.map(value => ({
            value,
            notes: new Set<number>()
        }))
    );
}

/**
 * Converts a Cell grid to a number grid.
 */
export function convertFromSudokuGrid(cellGrid: Cell[][]): number[][] {
    return cellGrid.map(row => row.map(cell => cell.value));
}

/**
 * Checks if a Cell grid is completely filled (no zeros).
 */
export function isGridComplete(grid: Cell[][]): boolean {
    for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 6; col++) {
            if (grid[row][col].value === 0) return false;
        }
    }
    return true;
}

/**
 * Creates a deep copy of a Cell grid.
 */
export function copyGrid(grid: Cell[][]): Cell[][] {
    return grid.map(row =>
        row.map(cell => ({
            value: cell.value,
            notes: new Set(cell.notes)
        }))
    );
}
