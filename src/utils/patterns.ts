import { FREE, type PatternId, type Ticket } from '../types/bingo';

export type Position = readonly [row: number, column: number];
export type PatternDefinition = { id: PatternId; label: string; description: string; orientations: Position[][] };
export type PatternProgress = { positions: Position[]; marked: number; required: number; complete: boolean; percent: number; orientationIndex: number };

const row = (r: number): Position[] => Array.from({ length: 5 }, (_, column) => [r, column] as const);
const column = (c: number): Position[] => Array.from({ length: 5 }, (_, r) => [r, c] as const);
const rotate = (positions: Position[], turns: number): Position[] => positions.map(([r, c]) => {
  let rowIndex = r; let colIndex = c;
  for (let i = 0; i < turns; i++) [rowIndex, colIndex] = [colIndex, 4 - rowIndex];
  return [rowIndex, colIndex] as const;
});
const uniqueOrientations = (shape: Position[]): Position[][] => {
  const seen = new Set<string>();
  return [0, 1, 2, 3].map((turns) => rotate(shape, turns)).filter((positions) => {
    const key = positions.map(([r, c]) => `${r}:${c}`).sort().join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
const X: Position[] = Array.from({ length: 5 }, (_, i) => [[i, i] as Position, [i, 4 - i] as Position]).flat().filter((position, index, positions) =>
  positions.findIndex(([r, c]) => r === position[0] && c === position[1]) === index,
);
const L: Position[] = [...Array.from({ length: 5 }, (_, r) => [r, 0] as const), ...Array.from({ length: 4 }, (_, c) => [4, c + 1] as const)];
const T: Position[] = [...row(0), ...Array.from({ length: 4 }, (_, r) => [r + 1, 2] as const)];

export const PATTERNS: readonly PatternDefinition[] = [
  { id: 'horizontal', label: 'Linha horizontal', description: 'Complete qualquer uma das cinco linhas.', orientations: Array.from({ length: 5 }, (_, r) => row(r)) },
  { id: 'vertical', label: 'Linha vertical', description: 'Complete qualquer uma das cinco colunas.', orientations: Array.from({ length: 5 }, (_, c) => column(c)) },
  { id: 'horizontal-or-vertical', label: 'Linha horizontal ou vertical', description: 'Complete qualquer uma das cinco linhas ou colunas.', orientations: [...Array.from({ length: 5 }, (_, r) => row(r)), ...Array.from({ length: 5 }, (_, c) => column(c))] },
  { id: 'diagonal', label: 'Uma diagonal', description: 'Complete qualquer uma das diagonais.', orientations: [[[0, 0], [1, 1], [2, 2], [3, 3], [4, 4]], [[0, 4], [1, 3], [2, 2], [3, 1], [4, 0]]] },
  { id: 'corners', label: 'Quatro cantos', description: 'Marque os quatro cantos da cartela.', orientations: [[[0, 0], [0, 4], [4, 0], [4, 4]]] },
  { id: 'x', label: 'X', description: 'Complete as duas diagonais.', orientations: [X] },
  { id: 'l', label: 'L', description: 'Complete o desenho em qualquer uma das quatro orientações.', orientations: uniqueOrientations(L) },
  { id: 't', label: 'T', description: 'Complete o desenho em qualquer uma das quatro orientações.', orientations: uniqueOrientations(T) },
  { id: 'cross', label: 'Cruz (+)', description: 'Complete a linha e a coluna centrais.', orientations: [[...row(2), ...column(2).filter(([r, c]) => r !== 2 || c !== 2)]] },
  { id: 'outer-square', label: 'Quadrado externo', description: 'Complete todo o contorno da cartela.', orientations: [[...row(0), ...row(4), ...column(0).slice(1, 4), ...column(4).slice(1, 4)]] },
  { id: 'blackout', label: 'Blackout', description: 'Marque todos os 24 números da cartela.', orientations: [Array.from({ length: 25 }, (_, i) => [Math.floor(i / 5), i % 5] as const)] },
];

export function getPatternPositions(patternId: PatternId): Position[][] {
  return PATTERNS.find((pattern) => pattern.id === patternId)?.orientations ?? [];
}

function evaluateOrientation(positions: Position[], ticket: Ticket, orientationIndex: number): PatternProgress {
  const numbered = positions.filter(([r, c]) => ticket.grid[r]?.[c] !== FREE && typeof ticket.grid[r]?.[c] === 'number');
  const marked = numbered.reduce((total, [r, c]) => total + (ticket.marked.includes(ticket.grid[r][c] as number) ? 1 : 0), 0);
  return { positions: [...positions], marked, required: numbered.length, complete: marked === numbered.length, percent: numbered.length === 0 ? 100 : Math.round(marked / numbered.length * 100), orientationIndex };
}

export function getPatternProgress(patternId: PatternId, ticket: Ticket): PatternProgress {
  const results = getPatternPositions(patternId).map((positions, index) => evaluateOrientation(positions, ticket, index));
  return results.reduce((best, current) => current.percent > best.percent ? current : best, results[0] ?? { positions: [], marked: 0, required: 0, complete: false, percent: 0, orientationIndex: 0 });
}

export function isPatternComplete(patternId: PatternId, ticket: Ticket): boolean {
  return getPatternPositions(patternId).some((positions, index) => evaluateOrientation(positions, ticket, index).complete);
}

export function arePatternNumbersDrawn(patternId: PatternId, ticket: Ticket, draws: number[], selectedPositions?: Position[]): boolean {
  const orientations = selectedPositions ? [selectedPositions] : getPatternPositions(patternId);
  return orientations.some((positions) => positions.every(([r, c]) => {
    const cell = ticket.grid[r]?.[c];
    return cell === FREE || (typeof cell === 'number' && draws.includes(cell));
  }));
}
