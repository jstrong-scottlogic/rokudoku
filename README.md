# Rokudoku - 6x6 Sudoku

A 6x6 Sudoku game built with HTML, CSS, and TypeScript.

## Project Structure

```
rokudoku/
├── src/
│   ├── interfaces.ts       # TypeScript interfaces (Cell, Command)
│   ├── commands.ts          # Command pattern implementations
│   ├── sudoku-generator.ts  # Puzzle generation logic
│   ├── sudoku.ts            # Main game logic
│   └── main.ts              # Application entry point
├── dist/                    # Compiled JavaScript (generated)
├── index.html               # Main HTML file
├── style.css                # Styles
└── tsconfig.json            # TypeScript configuration
```

## Development

### Build Commands

```bash
# Build the project once
npm run build

# Watch mode - rebuilds on file changes
npm run dev

# Clean build directory
npm run clean
```

### Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Build the project:
   ```bash
   npm run build
   ```

3. Open `index.html` in your web browser

## How to Play

- **Select cells**: Click on any empty (white) cell or use arrow keys to navigate
- **Fill numbers**: Type 1-6 on keyboard or click number buttons
- **Pencil mode**: Toggle pencil mode to add notes to cells
- **Clear**: Press Backspace/Delete or click the eraser button
- **Undo**: Click the undo button
- **Hints**: Click the lightbulb button for helpful suggestions

## Game Rules

6x6 Sudoku follows these rules:
- Each row must contain the numbers 1-6 exactly once
- Each column must contain the numbers 1-6 exactly once
- Each 3×2 block must contain the numbers 1-6 exactly once

## Features

- ✅ Interactive grid with keyboard navigation
- ✅ Pencil mode for notes
- ✅ Error detection with visual feedback
- ✅ Intelligent hint system with multiple strategies
- ✅ Undo functionality with command pattern
- ✅ Random puzzle generation
- ✅ Clean, modern UI
