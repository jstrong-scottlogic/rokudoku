import { Cell, Command } from './interfaces';
import { FillCellCommand, ToggleNoteCommand, ClearCellCommand } from './commands';
import { SudokuGenerator } from './sudoku-generator';

export class Sudoku {
    private grid: Cell[][];
    private solution: number[][];
    private givenCells: Set<string>;
    private selectedCell: { row: number; col: number } | null = null;
    private pencilMode: boolean = false;
    private errorCells: Set<string> = new Set();
    private hintCell: { row: number; col: number } | null = null;
    private highlightedCells: Set<string> = new Set();
    private commandHistory: Command[] = [];

    constructor() {
        const { grid, solution } = this.createInitialPuzzle();
        this.grid = grid;
        this.solution = solution;
        this.givenCells = this.markGivenCells();
        this.init();
    }

    private createInitialPuzzle(): { grid: Cell[][], solution: number[][] } {
        // Commented out random generation for testing
        // const generator = new SudokuGenerator();
        // const { puzzle, solution } = generator.generatePuzzle(12);

        // Hard-coded puzzle: 264100;100206;400000;001430;312560;540302
        const puzzle = [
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
    }

    private markGivenCells(): Set<string> {
        const given = new Set<string>();
        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 6; col++) {
                if (this.grid[row][col].value !== 0) {
                    given.add(`${row}-${col}`);
                }
            }
        }
        return given;
    }

    private init(): void {
        this.renderGrid();
        this.attachEventListeners();
        this.updateUndoButton();
    }

    private renderGrid(): void {
        const gridElement = document.getElementById('sudoku-grid');
        if (!gridElement) return;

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
                } else if (cellData.notes.size > 0) {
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

    private selectCell(row: number, col: number): void {
        if (this.givenCells.has(`${row}-${col}`)) {
            return;
        }

        this.selectedCell = { row, col };
        this.renderGrid();
    }

    private attachEventListeners(): void {
        const numberButtons = document.querySelectorAll('.number-btn');
        numberButtons.forEach(button => {
            button.addEventListener('click', () => {
                const number = parseInt((button as HTMLElement).dataset.number || '0');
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

    private getBlockCoordinates(row: number, col: number): { startRow: number; startCol: number } {
        const blockRow = Math.floor(row / 2);
        const blockCol = Math.floor(col / 3);
        return {
            startRow: blockRow * 2,
            startCol: blockCol * 3
        };
    }

    private checkForErrors(): void {
        this.errorCells.clear();

        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 6; col++) {
                const value = this.grid[row][col].value;
                if (value === 0) continue;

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
                const { startRow, startCol } = this.getBlockCoordinates(row, col);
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
    public setCellValue(row: number, col: number, value: number): void {
        this.grid[row][col].value = value;
    }

    public setCellNotes(row: number, col: number, notes: Set<number>): void {
        this.grid[row][col].notes = new Set(notes);
    }

    public clearCellNotes(row: number, col: number): void {
        this.grid[row][col].notes.clear();
    }

    public addCellNote(row: number, col: number, note: number): void {
        this.grid[row][col].notes.add(note);
    }

    public removeCellNote(row: number, col: number, note: number): void {
        this.grid[row][col].notes.delete(note);
    }

    private updateUndoButton(): void {
        const undoBtn = document.getElementById('undo-btn') as HTMLButtonElement;
        if (undoBtn) {
            undoBtn.disabled = this.commandHistory.length === 0;
        }
    }

    private executeCommand(command: Command): void {
        command.execute();
        this.commandHistory.push(command);
        this.hideHint();
        this.checkForErrors();
        this.renderGrid();
        this.updateUndoButton();
    }

    public undo(): void {
        if (this.commandHistory.length > 0) {
            const command = this.commandHistory.pop()!;
            command.undo();
            this.hideHint();
            this.checkForErrors();
            this.renderGrid();
            this.updateUndoButton();
        }
    }

    private fillCell(number: number): void {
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
                const command = new ToggleNoteCommand(this, row, col, number, wasAdding);
                this.executeCommand(command);
            }
        } else {
            // Only add command if value is actually changing or notes are being cleared
            if (cell.value !== number || cell.notes.size > 0) {
                const oldValue = cell.value;
                const oldNotes = new Set(cell.notes);
                const command = new FillCellCommand(this, row, col, number, oldValue, oldNotes);
                this.executeCommand(command);
            }
        }
    }

    private clearCell(): void {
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
            const command = new ClearCellCommand(this, row, col, oldValue, oldNotes);
            this.executeCommand(command);
        }
    }

    private getMaskForNumber(num: number): Set<string> {
        // Create a mask of all cells where this number CANNOT go
        const mask = new Set<string>();

        // For each existing instance of this number
        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 6; col++) {
                if (this.grid[row][col].value === num) {
                    // Mask the entire row
                    for (let c = 0; c < 6; c++) {
                        mask.add(`${row}-${c}`);
                    }

                    // Mask the entire column
                    for (let r = 0; r < 6; r++) {
                        mask.add(`${r}-${col}`);
                    }

                    // Mask the entire block
                    const { startRow, startCol } = this.getBlockCoordinates(row, col);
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

    private getInvertedMask(mask: Set<string>): Set<string> {
        const inverted = new Set<string>();
        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 6; col++) {
                const key = `${row}-${col}`;
                if (!mask.has(key) && this.grid[row][col].value === 0) {
                    inverted.add(key);
                }
            }
        }
        return inverted;
    }

    private checkUnitForSingleEmpty(unit: { row: number; col: number }[]): { row: number; col: number; value: number } | null {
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
                    return { row: emptyCell.row, col: emptyCell.col, value: num };
                }
            }
        }
        return null;
    }

    private hideHint(): void {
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
    }

    private showHint(): void {
        this.hideHint();

        // Priority 1: Check if any row, column, or block has only one empty cell
        for (let row = 0; row < 6; row++) {
            const rowCells = [];
            for (let col = 0; col < 6; col++) {
                rowCells.push({ row, col });
            }
            const hint = this.checkUnitForSingleEmpty(rowCells);
            if (hint) {
                // Highlight the entire row
                for (let c = 0; c < 6; c++) {
                    this.highlightedCells.add(`${row}-${c}`);
                }
                this.displayHint(hint.row, hint.col, hint.value, 'row');
                return;
            }
        }

        for (let col = 0; col < 6; col++) {
            const colCells = [];
            for (let row = 0; row < 6; row++) {
                colCells.push({ row, col });
            }
            const hint = this.checkUnitForSingleEmpty(colCells);
            if (hint) {
                // Highlight the entire column
                for (let r = 0; r < 6; r++) {
                    this.highlightedCells.add(`${r}-${col}`);
                }
                this.displayHint(hint.row, hint.col, hint.value, 'column');
                return;
            }
        }

        const rowGroups = [[0, 1], [2, 3], [4, 5]];
        const colGroups = [[0, 1, 2], [3, 4, 5]];
        for (const rowGroup of rowGroups) {
            for (const colGroup of colGroups) {
                const blockCells = [];
                for (const row of rowGroup) {
                    for (const col of colGroup) {
                        blockCells.push({ row, col });
                    }
                }
                const hint = this.checkUnitForSingleEmpty(blockCells);
                if (hint) {
                    // Highlight the entire block
                    for (const row of rowGroup) {
                        for (const col of colGroup) {
                            this.highlightedCells.add(`${row}-${col}`);
                        }
                    }
                    this.displayHint(hint.row, hint.col, hint.value, 'block');
                    return;
                }
            }
        }

        // Priority 2: Check if any number has only one valid position
        for (let num = 1; num <= 6; num++) {
            const mask = this.getMaskForNumber(num);
            const invertedMask = this.getInvertedMask(mask);

            if (invertedMask.size === 1) {
                const [key] = Array.from(invertedMask);
                const [row, col] = key.split('-').map(Number);

                // Highlight all cells with this number and the target cell
                for (let r = 0; r < 6; r++) {
                    for (let c = 0; c < 6; c++) {
                        if (this.grid[r][c].value === num) {
                            this.highlightedCells.add(`${r}-${c}`);
                        }
                    }
                }
                this.highlightedCells.add(key);

                this.displayHint(row, col, num, 'number-placement');
                return;
            }
        }

        // Priority 3: Check if any cell has only one valid number
        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 6; col++) {
                if (this.grid[row][col].value === 0) {
                    const validNumbers: number[] = [];
                    for (let num = 1; num <= 6; num++) {
                        const mask = this.getMaskForNumber(num);
                        const key = `${row}-${col}`;
                        if (!mask.has(key)) {
                            validNumbers.push(num);
                        }
                    }

                    if (validNumbers.length === 1) {
                        this.highlightedCells.add(`${row}-${col}`);
                        this.displayHint(row, col, validNumbers[0], 'cell-elimination');
                        return;
                    }
                }
            }
        }

        // No obvious hints found, suggest any valid move
        for (let num = 1; num <= 6; num++) {
            const mask = this.getMaskForNumber(num);
            const invertedMask = this.getInvertedMask(mask);

            if (invertedMask.size > 0) {
                const keys = Array.from(invertedMask);
                const randomKey = keys[Math.floor(Math.random() * keys.length)];
                const [row, col] = randomKey.split('-').map(Number);
                this.highlightedCells.add(randomKey);
                this.displayHint(row, col, num, 'general');
                return;
            }
        }

        // No hints available
        const hintMessage = document.getElementById('hint-message');
        const hintText = document.getElementById('hint-text');
        if (hintMessage && hintText) {
            hintText.textContent = 'No more hints available! The puzzle is complete.';
            hintMessage.classList.add('visible');
        }
        this.renderGrid();
    }

    private displayHint(row: number, col: number, value: number, hintType: string): void {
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
