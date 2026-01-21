import { Sudoku } from './sudoku';
import { parseURLParams, decodeGridState, decodeNoteState, encodeGridState, encodeNoteState, updateURL } from './url-state-manager';
import { getTodayISO } from './seeded-rng';

function initGame() {
    // Parse URL parameters
    const { seed, state, noteState } = parseURLParams();

    // Use seed from URL or default to today
    const effectiveSeed = seed || getTodayISO();

    // Decode state if provided
    let initialState: number[][] | undefined;
    let initialNotes: Set<number>[][] | undefined;

    try {
        if (state) {
            initialState = decodeGridState(state);
        }
        if (noteState) {
            initialNotes = decodeNoteState(noteState);
        }
    } catch (error) {
        console.error('Error parsing URL state:', error);
        // Continue without state if parsing fails
    }

    // Initialize game
    const game = new Sudoku(effectiveSeed, initialState, initialNotes);

    // Set up URL state sync
    game.setOnGridChangeCallback(() => {
        const currentGrid = game.getGrid();
        const currentState = encodeGridState(currentGrid);
        const currentNoteState = encodeNoteState(currentGrid);
        updateURL(game.getSeed(), currentState, currentNoteState);
    });

    // Initialize URL with current state (if not already present)
    if (!state || !noteState) {
        const currentGrid = game.getGrid();
        const currentState = encodeGridState(currentGrid);
        const currentNoteState = encodeNoteState(currentGrid);
        updateURL(effectiveSeed, currentState, currentNoteState, 0);  // No debounce for initial
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
} else {
    // DOM is already ready
    initGame();
}
