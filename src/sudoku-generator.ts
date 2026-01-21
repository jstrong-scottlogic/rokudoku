import { isValidPlacement, convertToSudokuGrid } from './sudoku-utils';
import { LogicalSolver } from './sudoku-solver';

/**
 * Sudoku puzzle generator using backtracking with logical solvability validation.
 * Generates complete 6x6 Sudoku grids and removes clues strategically while ensuring
 * unique solutions and logical solvability.
 */
export class SudokuGenerator {
    private random: () => number;

    /**
     * Creates a new SudokuGenerator.
     * @param randomFn Optional random number generator function. If not provided, uses Math.random()
     */
    constructor(randomFn?: () => number) {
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
    generatePuzzle(minClues: number = 12): { puzzle: number[][], solution: number[][] } {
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
    private generateCompleteSolution(): number[][] {
        const grid = Array(6).fill(0).map(() => Array(6).fill(0));

        const fillGrid = (pos: number): boolean => {
            if (pos === 36) return true; // All 36 cells filled

            const row = Math.floor(pos / 6);
            const col = pos % 6;

            // Shuffle numbers for randomness
            const numbers = this.shuffled([1, 2, 3, 4, 5, 6]);

            for (const num of numbers) {
                if (isValidPlacement(grid, row, col, num)) {
                    grid[row][col] = num;
                    if (fillGrid(pos + 1)) return true;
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
    private hasUniqueSolution(puzzle: number[][]): boolean {
        let solutionCount = 0;

        const countSolutions = (grid: number[][], pos: number): void => {
            if (solutionCount > 1) return; // Early exit - already found multiple solutions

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
                if (isValidPlacement(grid, row, col, num)) {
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
    private createPuzzleWithLogic(solution: number[][], minClues: number): number[][] {
        const puzzle = solution.map(row => [...row]);
        const allPositions = this.getAllPositions();
        const shuffledPositions = this.shuffled(allPositions);

        let cluesRemaining = 36;

        for (const [row, col] of shuffledPositions) {
            if (cluesRemaining <= minClues) break;

            const originalValue = puzzle[row][col];
            puzzle[row][col] = 0; // Try removing this clue

            // Validation 1: Check if puzzle still has unique solution
            if (!this.hasUniqueSolution(puzzle)) {
                puzzle[row][col] = originalValue; // Restore - removal breaks uniqueness
                continue;
            }

            // Validation 2: Check if puzzle is logically solvable
            const cellGrid = convertToSudokuGrid(puzzle);
            const solver = new LogicalSolver(cellGrid);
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
    private getAllPositions(): [number, number][] {
        const positions: [number, number][] = [];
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
    private shuffled<T>(array: T[]): T[] {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(this.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }
}
