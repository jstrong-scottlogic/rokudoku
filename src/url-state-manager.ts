import { Cell } from './interfaces';

/**
 * Convert (row, col) position to block index and cell index within block
 */
function positionToBlockCell(row: number, col: number): { blockIdx: number, cellIdx: number } {
    const blockRow = Math.floor(row / 2);  // 0, 1, or 2
    const blockCol = Math.floor(col / 3);  // 0 or 1
    const blockIdx = blockRow * 2 + blockCol;  // 0-5

    const localRow = row % 2;  // 0 or 1
    const localCol = col % 3;  // 0, 1, or 2
    const cellIdx = localRow * 3 + localCol;  // 0-5

    return { blockIdx, cellIdx };
}

/**
 * Convert block index and cell index to (row, col) position
 */
function blockCellToPosition(blockIdx: number, cellIdx: number): { row: number, col: number } {
    const blockRow = Math.floor(blockIdx / 2);  // 0, 1, or 2
    const blockCol = blockIdx % 2;  // 0 or 1

    const localRow = Math.floor(cellIdx / 3);  // 0 or 1
    const localCol = cellIdx % 3;  // 0, 1, or 2

    const row = blockRow * 2 + localRow;
    const col = blockCol * 3 + localCol;

    return { row, col };
}

/**
 * Encode grid state as URL parameter
 * Format: 6 blocks separated by hyphens, each block has 6 digits
 */
export function encodeGridState(grid: Cell[][]): string {
    const blocks: string[] = [];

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
export function encodeNoteState(grid: Cell[][]): string {
    const blocks: string[] = [];

    for (let blockIdx = 0; blockIdx < 6; blockIdx++) {
        const cells: string[] = [];
        for (let cellIdx = 0; cellIdx < 6; cellIdx++) {
            const { row, col } = blockCellToPosition(blockIdx, cellIdx);
            const notes = grid[row][col].notes;
            if (notes.size === 0) {
                cells.push('0');
            } else {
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
export function decodeGridState(stateStr: string): number[][] {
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
export function decodeNoteState(noteStateStr: string): Set<number>[][] {
    const notes = Array(6).fill(0).map(() =>
        Array(6).fill(0).map(() => new Set<number>())
    );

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
export function parseURLParams(): {
    seed: string | null,
    state: string | null,
    noteState: string | null
} {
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
let updateTimeout: number | null = null;

export function updateURL(seed: string, state: string, noteState: string, debounceMs: number = 300): void {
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
