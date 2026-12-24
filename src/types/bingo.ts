export const FREE = 'LIVRE' as const;
export type BingoCell = number | typeof FREE;
export type Ticket = { id: number; grid: BingoCell[][]; marked: number[] };
export type AnnouncerState = { started: boolean; draws: number[]; sound: boolean; voice: boolean };
