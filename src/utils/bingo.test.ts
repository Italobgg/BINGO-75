import { describe, expect, it } from 'vitest';
import { drawNext, formatBingoNumber, generateTicket, generateTickets, getBingoLetter, getCompletedLines, isFullTicket, isValidTicket, ranges, toggleMarked } from './bingo';
import { FREE, type Ticket } from '../types/bingo';

describe('cartelas de Bingo 75', () => {
  it('gera cartelas 5x5 com 24 números e um LIVRE central', () => {
    for (let i = 0; i < 50; i++) {
      const grid = generateTicket(i).grid;
      expect(grid).toHaveLength(5);
      expect(grid.every((row) => row.length === 5)).toBe(true);
      expect(grid.flat().filter((cell) => typeof cell === 'number')).toHaveLength(24);
      expect(grid.flat().filter((cell) => cell === FREE)).toHaveLength(1);
      expect(grid[2][2]).toBe(FREE);
      expect(isValidTicket(grid)).toBe(true);
    }
  });

  it('mantém a faixa numérica de cada coluna, sem duplicados ou valores fora de 1–75', () => {
    const grid = generateTicket(1).grid;
    const numbers = grid.flat().filter((cell): cell is number => typeof cell === 'number');
    expect(new Set(numbers).size).toBe(24);
    expect(numbers.every((n) => n >= 1 && n <= 75)).toBe(true);
    ranges.forEach(([min, max], column) => {
      const values = grid.map((row) => row[column]).filter((cell): cell is number => typeof cell === 'number');
      expect(values).toHaveLength(column === 2 ? 4 : 5);
      expect(values.every((n) => n >= min && n <= max)).toBe(true);
    });
  });

  it('não repete cartelas na mesma geração', () => {
    const tickets = generateTickets(12);
    expect(tickets).toHaveLength(12);
    expect(new Set(tickets.map((ticket) => ticket.grid.flat().join(','))).size).toBe(12);
  });

  it('marca e desmarca números mantendo o espaço LIVRE automático', () => {
    const marked = toggleMarked([], 7);
    expect(marked).toEqual([7]);
    expect(toggleMarked(marked, 7)).toEqual([]);
    const ticket = generateTicket(2);
    expect(ticket.grid[2][2]).toBe(FREE);
    expect(ticket.marked).not.toContain(FREE);
  });

  it('detecta uma e duas linhas horizontais incluindo o espaço LIVRE', () => {
    const ticket: Ticket = {
      id: 1,
      grid: [[1, 16, 31, 46, 61], [2, 17, 32, 47, 62], [3, 18, FREE, 48, 63], [4, 19, 33, 49, 64], [5, 20, 34, 50, 65]],
      marked: [3, 18, 48, 63],
    };
    expect(getCompletedLines(ticket)).toBe(1);
    ticket.marked.push(1, 16, 31, 46, 61);
    expect(getCompletedLines(ticket)).toBe(2);
  });

  it('só considera cartela cheia com os 24 números marcados', () => {
    const ticket = generateTicket(3);
    const numbers = ticket.grid.flat().filter((cell): cell is number => typeof cell === 'number');
    ticket.marked = numbers.slice(0, 23);
    expect(isFullTicket(ticket)).toBe(false);
    ticket.marked = numbers;
    expect(isFullTicket(ticket)).toBe(true);
    expect(getCompletedLines(ticket)).toBe(5);
  });
});

describe('sorteador de Bingo 75', () => {
  it('não repete números e encerra depois dos 75', () => {
    const draws: number[] = [];
    for (let i = 0; i < 75; i++) {
      const next = drawNext(draws);
      expect(next).not.toBeNull();
      expect(next).toBeGreaterThanOrEqual(1);
      expect(next).toBeLessThanOrEqual(75);
      draws.push(next!);
    }
    expect(new Set(draws).size).toBe(75);
    expect(drawNext(draws)).toBeNull();
  });
});

describe('identificação das letras do Bingo 75', () => {
  it.each([[1, 'B'], [15, 'B'], [16, 'I'], [30, 'I'], [31, 'N'], [45, 'N'], [46, 'G'], [60, 'G'], [61, 'O'], [75, 'O']] as const)(
    'mapeia %i para %s',
    (number, letter) => {
      expect(getBingoLetter(number)).toBe(letter);
      expect(formatBingoNumber(number)).toBe(`${letter}-${String(number).padStart(2, '0')}`);
    },
  );

  it.each([0, -1, 76, 100, 1.5, Number.NaN])('rejeita o limite inválido %s', (number) => {
    expect(getBingoLetter(number)).toBeNull();
    expect(formatBingoNumber(number)).toBeNull();
  });
});
