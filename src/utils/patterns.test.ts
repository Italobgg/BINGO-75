import { describe, expect, it } from 'vitest';
import { FREE, type PatternId, type Ticket } from '../types/bingo';
import { arePatternNumbersDrawn, getPatternPositions, getPatternProgress, isPatternComplete, PATTERNS } from './patterns';

const makeTicket = (): Ticket => ({
  id: 1,
  grid: Array.from({ length: 5 }, (_, row) => Array.from({ length: 5 }, (_, column) => row === 2 && column === 2 ? FREE : row * 5 + column + 1)),
  marked: [],
});
const markPositions = (ticket: Ticket, positions: readonly (readonly [number, number])[]) => {
  ticket.marked = positions.flatMap(([row, column]) => {
    const cell = ticket.grid[row][column];
    return typeof cell === 'number' ? [cell] : [];
  });
};

describe('motor de padrões do Bingo 75', () => {
  it.each(PATTERNS.map(({ id, label }) => [id, label] as const))('completa o padrão %s (%s)', (patternId) => {
    const ticket = makeTicket();
    const positions = getPatternPositions(patternId)[0];
    markPositions(ticket, positions);
    expect(isPatternComplete(patternId, ticket)).toBe(true);
    expect(getPatternProgress(patternId, ticket).complete).toBe(true);
  });

  it.each(['l', 't'] as const)('suporta todas as orientações de %s', (patternId) => {
    const orientations = getPatternPositions(patternId);
    expect(orientations).toHaveLength(4);
    for (const positions of orientations) {
      const ticket = makeTicket();
      markPositions(ticket, positions);
      expect(isPatternComplete(patternId, ticket)).toBe(true);
    }
  });

  it('usa as formas tradicionais de X, cruz, diagonais, cantos e quadrado externo', () => {
    const expectedCounts: Partial<Record<PatternId, number>> = { x: 9, cross: 9, diagonal: 5, corners: 4, 'outer-square': 16 };
    for (const [patternId, count] of Object.entries(expectedCounts) as [PatternId, number][]) {
      expect(getPatternPositions(patternId)[0]).toHaveLength(count);
    }
    expect(getPatternPositions('diagonal')).toHaveLength(2);
  });

  it('conta o LIVRE como completo sem exigir que seja marcado', () => {
    const ticket = makeTicket();
    const diagonal = getPatternPositions('diagonal')[0];
    markPositions(ticket, diagonal);
    expect(ticket.marked).not.toContain(FREE);
    expect(getPatternProgress('diagonal', ticket).required).toBe(4);
    expect(getPatternProgress('diagonal', ticket).marked).toBe(4);
    expect(isPatternComplete('diagonal', ticket)).toBe(true);
  });

  it('mantém o progresso incompleto e bloqueia números ainda não sorteados', () => {
    const ticket = makeTicket();
    const positions = getPatternPositions('corners')[0];
    markPositions(ticket, positions.slice(0, 3));
    expect(getPatternProgress('corners', ticket)).toMatchObject({ marked: 3, required: 4, complete: false, percent: 75 });
    expect(isPatternComplete('corners', ticket)).toBe(false);
    markPositions(ticket, positions);
    const requiredNumbers = ticket.marked;
    expect(arePatternNumbersDrawn('corners', ticket, requiredNumbers)).toBe(true);
    expect(arePatternNumbersDrawn('corners', ticket, requiredNumbers.slice(1))).toBe(false);
  });

  it('blackout requer os 24 números e nunca conta o LIVRE como número', () => {
    const ticket = makeTicket();
    const blackout = getPatternPositions('blackout')[0];
    expect(blackout).toHaveLength(25);
    markPositions(ticket, blackout.slice(0, -1));
    expect(getPatternProgress('blackout', ticket)).toMatchObject({ marked: 23, required: 24, complete: false });
    markPositions(ticket, blackout);
    expect(getPatternProgress('blackout', ticket)).toMatchObject({ marked: 24, required: 24, complete: true });
    expect(isPatternComplete('blackout', ticket)).toBe(true);
  });
});
