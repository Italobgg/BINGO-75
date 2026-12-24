import { FREE, type BingoCell, type Ticket } from '../types/bingo';

export const ranges: ReadonlyArray<readonly [number, number]> = [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75]];
export type BingoLetter = 'B' | 'I' | 'N' | 'G' | 'O';
const letters: readonly BingoLetter[] = ['B', 'I', 'N', 'G', 'O'];
export function getBingoLetter(number: number): BingoLetter | null {
  if (!Number.isInteger(number) || number < 1 || number > 75) return null;
  return letters[Math.floor((number - 1) / 15)];
}
export function formatBingoNumber(number: number): string | null {
  const letter = getBingoLetter(number);
  return letter ? `${letter}-${String(number).padStart(2, '0')}` : null;
}
const shuffle = <T,>(items: T[]): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export function generateTicket(id: number): Ticket {
  const columns = ranges.map(([min, max], column) => {
    const amount = column === 2 ? 4 : 5;
    return shuffle(Array.from({ length: max - min + 1 }, (_, i) => min + i)).slice(0, amount);
  });
  const grid: BingoCell[][] = Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 5 }, (_, column) => row === 2 && column === 2 ? FREE : columns[column][column === 2 && row > 2 ? row - 1 : row]),
  );
  return { id, grid, marked: [] };
}

export function generateTickets(count: number): Ticket[] {
  const result: Ticket[] = [];
  const seen = new Set<string>();
  while (result.length < Math.max(0, Math.min(12, count))) {
    const ticket = generateTicket(Date.now() + result.length);
    const signature = ticket.grid.flat().join(',');
    if (!seen.has(signature)) {
      result.push(ticket);
      seen.add(signature);
    }
  }
  return result;
}

export function isValidTicket(grid: BingoCell[][]): boolean {
  if (grid.length !== 5 || grid.some((row) => row.length !== 5)) return false;
  if (grid[2][2] !== FREE || grid.flat().filter((cell) => cell === FREE).length !== 1) return false;
  const numbers = grid.flat().filter((cell): cell is number => typeof cell === 'number');
  if (numbers.length !== 24 || new Set(numbers).size !== 24 || numbers.some((n) => n < 1 || n > 75)) return false;
  return ranges.every(([min, max], column) => {
    const values = grid.map((row) => row[column]).filter((cell): cell is number => typeof cell === 'number');
    const expected = column === 2 ? 4 : 5;
    return values.length === expected && values.every((n) => n >= min && n <= max);
  });
}

export function toggleMarked(marked: number[], number: number): number[] {
  return marked.includes(number) ? marked.filter((n) => n !== number) : [...marked, number];
}

function isCellComplete(ticket: Ticket, row: number, column: number): boolean {
  const cell = ticket.grid[row]?.[column];
  return cell === FREE || (typeof cell === 'number' && ticket.marked.includes(cell));
}

export function getCompletedHorizontalLines(ticket: Ticket): number {
  return Array.from({ length: 5 }, (_, row) => row).filter((row) => Array.from({ length: 5 }, (_, column) => column).every((column) => isCellComplete(ticket, row, column))).length;
}

export function getCompletedVerticalLines(ticket: Ticket): number {
  return Array.from({ length: 5 }, (_, column) => column).filter((column) => Array.from({ length: 5 }, (_, row) => row).every((row) => isCellComplete(ticket, row, column))).length;
}

export function getCompletedLineScore(ticket: Ticket): { horizontal: number; vertical: number; total: number } {
  const horizontal = getCompletedHorizontalLines(ticket);
  const vertical = getCompletedVerticalLines(ticket);
  return { horizontal, vertical, total: horizontal + vertical };
}

/** @deprecated Use getCompletedHorizontalLines for explicit horizontal scoring. */
export function getCompletedLines(ticket: Ticket): number {
  return getCompletedHorizontalLines(ticket);
}

export function isFullTicket(ticket: Ticket): boolean {
  return ticket.grid.flat().filter((cell): cell is number => typeof cell === 'number').every((number) => ticket.marked.includes(number));
}

export function drawNext(draws: number[]): number | null {
  const remaining = Array.from({ length: 75 }, (_, i) => i + 1).filter((number) => !draws.includes(number));
  return remaining.length ? remaining[Math.floor(Math.random() * remaining.length)] : null;
}
