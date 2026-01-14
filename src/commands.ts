import { Command } from './interfaces';
import type { Sudoku } from './sudoku';

export class FillCellCommand implements Command {
    private sudoku: Sudoku;
    private row: number;
    private col: number;
    private newValue: number;
    private oldValue: number;
    private oldNotes: Set<number>;

    constructor(sudoku: Sudoku, row: number, col: number, newValue: number, oldValue: number, oldNotes: Set<number>) {
        this.sudoku = sudoku;
        this.row = row;
        this.col = col;
        this.newValue = newValue;
        this.oldValue = oldValue;
        this.oldNotes = new Set(oldNotes);
    }

    execute(): void {
        this.sudoku.setCellValue(this.row, this.col, this.newValue);
        this.sudoku.clearCellNotes(this.row, this.col);
    }

    undo(): void {
        this.sudoku.setCellValue(this.row, this.col, this.oldValue);
        this.sudoku.setCellNotes(this.row, this.col, this.oldNotes);
    }
}

export class ToggleNoteCommand implements Command {
    private sudoku: Sudoku;
    private row: number;
    private col: number;
    private note: number;
    private wasAdding: boolean;

    constructor(sudoku: Sudoku, row: number, col: number, note: number, wasAdding: boolean) {
        this.sudoku = sudoku;
        this.row = row;
        this.col = col;
        this.note = note;
        this.wasAdding = wasAdding;
    }

    execute(): void {
        if (this.wasAdding) {
            this.sudoku.addCellNote(this.row, this.col, this.note);
        } else {
            this.sudoku.removeCellNote(this.row, this.col, this.note);
        }
    }

    undo(): void {
        if (this.wasAdding) {
            this.sudoku.removeCellNote(this.row, this.col, this.note);
        } else {
            this.sudoku.addCellNote(this.row, this.col, this.note);
        }
    }
}

export class ClearCellCommand implements Command {
    private sudoku: Sudoku;
    private row: number;
    private col: number;
    private oldValue: number;
    private oldNotes: Set<number>;

    constructor(sudoku: Sudoku, row: number, col: number, oldValue: number, oldNotes: Set<number>) {
        this.sudoku = sudoku;
        this.row = row;
        this.col = col;
        this.oldValue = oldValue;
        this.oldNotes = new Set(oldNotes);
    }

    execute(): void {
        this.sudoku.setCellValue(this.row, this.col, 0);
        this.sudoku.clearCellNotes(this.row, this.col);
    }

    undo(): void {
        this.sudoku.setCellValue(this.row, this.col, this.oldValue);
        this.sudoku.setCellNotes(this.row, this.col, this.oldNotes);
    }
}
