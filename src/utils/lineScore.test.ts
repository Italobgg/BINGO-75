import { describe, expect, it } from 'vitest';
import { FREE, type Ticket } from '../types/bingo';
import { getCompletedHorizontalLines, getCompletedLineScore, getCompletedVerticalLines } from './bingo';
import { getPatternProgress } from './patterns';

const createTicket = (marked: number[] = []): Ticket => ({
  id: 1,
  grid: [
    [1, 2, 3, 4, 5],
    [6, 7, 8, 9, 10],
    [11, 12, FREE, 13, 14],
    [15, 16, 17, 18, 19],
    [20, 21, 22, 23, 24],
  ],
  marked,
});
const completeRow = (row: number): number[] => {
  const ticket = createTicket();
  return ticket.grid[row].filter((cell): cell is number => typeof cell === 'number');
};
const completeColumn = (column: number): number[] => {
  const ticket = createTicket();
  return ticket.grid.map((row) => row[column]).filter((cell): cell is number => typeof cell === 'number');
};

describe('pontuação independente de linhas e colunas', () => {
  it('conta nenhuma linha ou coluna completa', () => {
    expect(getCompletedLineScore(createTicket())).toEqual({ horizontal: 0, vertical: 0, total: 0 });
  });

  it('conta uma linha horizontal completa', () => {
    const ticket = createTicket(completeRow(0));
    expect(getCompletedHorizontalLines(ticket)).toBe(1);
    expect(getCompletedVerticalLines(ticket)).toBe(0);
  });

  it('conta duas linhas horizontais completas individualmente', () => {
    const ticket = createTicket([...completeRow(0), ...completeRow(4)]);
    expect(getCompletedHorizontalLines(ticket)).toBe(2);
  });

  it('conta uma coluna vertical completa, incluindo a célula LIVRE', () => {
    const ticket = createTicket(completeColumn(2));
    expect(getCompletedVerticalLines(ticket)).toBe(1);
    expect(ticket.marked).not.toContain(FREE);
  });

  it('conta duas colunas verticais completas individualmente', () => {
    const ticket = createTicket([...completeColumn(0), ...completeColumn(4)]);
    expect(getCompletedVerticalLines(ticket)).toBe(2);
  });

  it('soma uma linha horizontal e uma coluna vertical como duas unidades', () => {
    const ticket = createTicket([...completeRow(0), ...completeColumn(2)]);
    expect(getCompletedLineScore(ticket)).toEqual({ horizontal: 1, vertical: 1, total: 2 });
  });

  it('considera o espaço LIVRE automaticamente preenchido na linha central', () => {
    const ticket = createTicket([11, 12, 13, 14]);
    expect(getCompletedHorizontalLines(ticket)).toBe(1);
  });

  it('contabiliza cartela totalmente preenchida como cinco linhas e cinco colunas', () => {
    const ticket = createTicket(Array.from({ length: 24 }, (_, index) => index + 1));
    expect(getCompletedLineScore(ticket)).toEqual({ horizontal: 5, vertical: 5, total: 10 });
  });

  it('não contabiliza marcação parcial como linha ou coluna completa', () => {
    const ticket = createTicket([1, 2, 3, 4, 6, 11, 16]);
    expect(getCompletedLineScore(ticket)).toEqual({ horizontal: 0, vertical: 0, total: 0 });
  });

  it('mantém a pontuação independente do padrão de vitória escolhido', () => {
    const ticket = createTicket(completeRow(0));
    expect(getPatternProgress('x', ticket).complete).toBe(false);
    expect(getCompletedLineScore(ticket)).toEqual({ horizontal: 1, vertical: 0, total: 1 });
  });
});
