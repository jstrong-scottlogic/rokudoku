export interface Cell {
    value: number;
    notes: Set<number>;
}

export interface Command {
    execute(): void;
    undo(): void;
}

export interface Move {
    row: number;
    col: number;
    value: number;
    technique: 'naked-single' | 'hidden-single' | 'cell-elimination';
}
