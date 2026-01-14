export interface Cell {
    value: number;
    notes: Set<number>;
}

export interface Command {
    execute(): void;
    undo(): void;
}
