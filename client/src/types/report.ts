export type Row = [name: string, current: number, optimized: number];
export type Report = {
  id: string;
  name: string;
  date: string;
  rows: Row[];
  current: number;
  optimized: number;
  saved: number;
  percent: string;
};
