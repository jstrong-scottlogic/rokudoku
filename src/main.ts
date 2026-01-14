import { Sudoku } from './sudoku';

function initGame() {
    new Sudoku();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
} else {
    // DOM is already ready
    initGame();
}
