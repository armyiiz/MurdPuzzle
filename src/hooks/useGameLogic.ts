import { useRef, useState } from 'react';
import type { Category } from '../types/level';

export type CellState = 'empty' | 'O' | 'X' | '?' | 'A';
export type ManualMark = Exclude<CellState, 'empty' | 'A'>;
export type GridState = Record<string, Record<string, CellState>>;

const historyLimit = 50;

function pairKey(first: string, second: string) {
  return [first, second].sort().join('-');
}

function applyAutoCrosses(grid: GridState, categories: Category[]): GridState {
  const next = Object.fromEntries(Object.entries(grid).map(([key, cells]) => [
    key, Object.fromEntries(Object.entries(cells).filter(([, state]) => state !== 'A' && state !== 'empty')),
  ]));

  categories.forEach((row, index) => {
    for (const column of categories.slice(index + 1)) {
      const cells = next[pairKey(row.id, column.id)];
      if (!cells) continue;

      for (const rowItem of row.items) {
        for (const columnItem of column.items) {
          if (cells[pairKey(rowItem, columnItem)] !== 'O') continue;
          for (const other of row.items) {
            const key = pairKey(other, columnItem);
            if (!cells[key]) cells[key] = 'A';
          }
          for (const other of column.items) {
            const key = pairKey(rowItem, other);
            if (!cells[key]) cells[key] = 'A';
          }
        }
      }
    }
  });
  return next;
}

type Board = { grid: GridState; history: GridState[] };

export function useGameLogic(categories: Category[], initialGrid: GridState, onChange: (grid: GridState) => void) {
  const [board, setBoard] = useState<Board>(() => ({
    grid: applyAutoCrosses(initialGrid, categories),
    history: [],
  }));
  const latest = useRef(board);

  function commit(grid: GridState, history: GridState[]) {
    const next = { grid, history };
    latest.current = next;
    setBoard(next);
    onChange(grid);
  }

  function record(grid: GridState) {
    const previous = latest.current;
    commit(grid, [...previous.history.slice(1 - historyLimit), previous.grid]);
  }

  function markCell(row: Category, column: Category, rowItem: string, columnItem: string, mark: ManualMark) {
    const current = latest.current.grid;
    const blockKey = pairKey(row.id, column.id);
    const cellKey = pairKey(rowItem, columnItem);
    const cells = { ...current[blockKey] };
    const wasMarked = cells[cellKey] === mark;

    if (wasMarked) {
      delete cells[cellKey];
    } else {
      if (mark === 'O') {
        for (const item of row.items) {
          const key = pairKey(item, columnItem);
          if (cells[key] === 'O') delete cells[key];
        }
        for (const item of column.items) {
          const key = pairKey(rowItem, item);
          if (cells[key] === 'O') delete cells[key];
        }
      }
      cells[cellKey] = mark;
    }

    record(applyAutoCrosses({ ...current, [blockKey]: cells }, categories));
  }

  function undo() {
    const { history } = latest.current;
    const previous = history.at(-1);
    if (previous) commit(previous, history.slice(0, -1));
  }

  return {
    getCellState: (row: Category, column: Category, rowItem: string, columnItem: string): CellState =>
      board.grid[pairKey(row.id, column.id)]?.[pairKey(rowItem, columnItem)] ?? 'empty',
    markCell,
    undo,
    resetGrid: () => record({}),
    canUndo: board.history.length > 0,
    hasMarks: Object.values(board.grid).some(cells => Object.keys(cells).length > 0),
  };
}
