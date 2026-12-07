import { parseReport, type OrderReport } from './format.ts';

export function publishReport(text: string, _source: OrderReport | null): OrderReport | null {
  return parseReport(text);
}
