import { parseReport, type OrderReport } from './format.ts';

export function verifyReport(text: string, source: OrderReport | null): OrderReport | null {
  const report = parseReport(text);
  if (source === null || report === null) return null;
  return report.date === source.date && report.status === source.status && report.count === source.count
    ? report : null;
}
