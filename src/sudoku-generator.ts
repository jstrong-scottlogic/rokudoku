// Sudoku puzzle generator using constraint propagation (adapted from Norvig's approach)
export class SudokuGenerator {
    private digits = '123456';
    private rows = 'ABCDEF';
    private cols = '123456';
    private squares: string[];
    private unitlist: string[][];
    private units: Map<string, string[][]>;
    private peers: Map<string, Set<string>>;

    constructor() {
        this.squares = this.cross(this.rows, this.cols);
        this.unitlist = this.createUnitList();
        this.units = this.createUnits();
        this.peers = this.createPeers();
    }

    private cross(a: string, b: string): string[] {
        const result: string[] = [];
        for (const charA of a) {
            for (const charB of b) {
                result.push(charA + charB);
            }
        }
        return result;
    }

    private createUnitList(): string[][] {
        const units: string[][] = [];

        // Column units
        for (const c of this.cols) {
            units.push(this.cross(this.rows, c));
        }

        // Row units
        for (const r of this.rows) {
            units.push(this.cross(r, this.cols));
        }

        // Block units (3x2 blocks: 3 wide, 2 tall)
        const rowGroups = ['AB', 'CD', 'EF'];
        const colGroups = ['123', '456'];
        for (const rs of rowGroups) {
            for (const cs of colGroups) {
                units.push(this.cross(rs, cs));
            }
        }

        return units;
    }

    private createUnits(): Map<string, string[][]> {
        const units = new Map<string, string[][]>();
        for (const s of this.squares) {
            const squareUnits = this.unitlist.filter(u => u.includes(s));
            units.set(s, squareUnits);
        }
        return units;
    }

    private createPeers(): Map<string, Set<string>> {
        const peers = new Map<string, Set<string>>();
        for (const s of this.squares) {
            const squareUnits = this.units.get(s) || [];
            const peerSet = new Set<string>();
            for (const unit of squareUnits) {
                for (const peer of unit) {
                    if (peer !== s) {
                        peerSet.add(peer);
                    }
                }
            }
            peers.set(s, peerSet);
        }
        return peers;
    }

    private eliminate(values: Map<string, string>, s: string, d: string): Map<string, string> | false {
        if (!values.get(s)?.includes(d)) {
            return values;
        }

        values.set(s, values.get(s)!.replace(d, ''));

        // If a square has no values, it's a contradiction
        if (values.get(s)!.length === 0) {
            return false;
        }

        // If a square has only one value, eliminate it from peers
        if (values.get(s)!.length === 1) {
            const d2 = values.get(s)!;
            const peers = this.peers.get(s)!;
            for (const s2 of peers) {
                const result = this.eliminate(values, s2, d2);
                if (result === false) {
                    return false;
                }
            }
        }

        // If a unit has only one place for a value, put it there
        const units = this.units.get(s)!;
        for (const u of units) {
            const dplaces = u.filter(s => values.get(s)?.includes(d));
            if (dplaces.length === 0) {
                return false;
            } else if (dplaces.length === 1) {
                const result = this.assign(values, dplaces[0], d);
                if (result === false) {
                    return false;
                }
            }
        }

        return values;
    }

    private assign(values: Map<string, string>, s: string, d: string): Map<string, string> | false {
        const otherValues = values.get(s)!.replace(d, '');
        for (const d2 of otherValues) {
            const result = this.eliminate(values, s, d2);
            if (result === false) {
                return false;
            }
        }
        return values;
    }

    private shuffled<T>(array: T[]): T[] {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    generatePuzzle(minGivens: number = 10): { puzzle: number[][], solution: number[][] } {
        const values = new Map<string, string>();
        for (const s of this.squares) {
            values.set(s, this.digits);
        }

        for (const s of this.shuffled(this.squares)) {
            const possibleDigits = values.get(s)!;
            if (possibleDigits.length === 0) break;

            const d = possibleDigits[Math.floor(Math.random() * possibleDigits.length)];
            const result = this.assign(values, s, d);
            if (result === false) {
                break;
            }

            const filledSquares = this.squares.filter(s => values.get(s)!.length === 1);
            const uniqueDigits = new Set(filledSquares.map(s => values.get(s)!));

            if (filledSquares.length >= minGivens && uniqueDigits.size >= 4) {
                const solution = this.valuesToGrid(values);
                const puzzle = this.createPuzzleFromSolution(solution, minGivens);
                return { puzzle, solution };
            }
        }

        // If we didn't get a valid puzzle, try again
        return this.generatePuzzle(minGivens);
    }

    private createPuzzleFromSolution(solution: number[][], numGivens: number): number[][] {
        const puzzle: number[][] = solution.map(row => [...row]);
        const positions = this.shuffled(this.squares);
        let removed = 0;
        const target = 36 - numGivens;

        for (const pos of positions) {
            if (removed >= target) break;
            const row = Math.floor(this.squares.indexOf(pos) / 6);
            const col = this.squares.indexOf(pos) % 6;
            puzzle[row][col] = 0;
            removed++;
        }

        return puzzle;
    }

    private valuesToGrid(values: Map<string, string>): number[][] {
        const grid: number[][] = Array(6).fill(0).map(() => Array(6).fill(0));

        for (let i = 0; i < this.squares.length; i++) {
            const s = this.squares[i];
            const row = Math.floor(i / 6);
            const col = i % 6;
            const value = values.get(s)!;

            if (value.length === 1) {
                grid[row][col] = parseInt(value);
            }
        }

        return grid;
    }
}
