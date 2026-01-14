# Rokudoku - 6x6 Sudoku

A simple 6x6 Sudoku game built with HTML, CSS, and TypeScript.

## How to Play

1. Open `index.html` in your web browser
2. Click on any empty cell (white cells) to select it
3. Click one of the number buttons (1-6) to fill the selected cell
4. Gray cells are given numbers and cannot be changed

## Development

If you make changes to `sudoku.ts`, recompile it with:

```bash
npx tsc --target ES2015 --lib ES2015,DOM sudoku.ts
```

## Game Rules

6x6 Sudoku follows these rules:
- Each row must contain the numbers 1-6 exactly once
- Each column must contain the numbers 1-6 exactly once
- Each 2x3 box must contain the numbers 1-6 exactly once
