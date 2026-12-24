export const FREE = 'LIVRE' as const;
export type BingoCell = number | typeof FREE;
export type Ticket = { id: number; grid: BingoCell[][]; marked: number[]; declared?: boolean };
export type PatternId = 'horizontal' | 'vertical' | 'horizontal-or-vertical' | 'diagonal' | 'corners' | 'x' | 'l' | 't' | 'cross' | 'outer-square' | 'blackout';
export type AnnouncerState = { started: boolean; draws: number[]; sound: boolean; voice: boolean; patternId: PatternId; prizeName: string };
