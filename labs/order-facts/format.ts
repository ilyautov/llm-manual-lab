export interface OrderReport {
  date: string;
  status: 'paid';
  count: number;
}

export function parseReport(text: string): OrderReport | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;
  const { date, status, count } = value as Record<string, unknown>;
  if (
    Object.keys(value).length !== 3 ||
    typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(date) ||
    status !== 'paid' || typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0
  ) return null;
  return { date, status, count };
}
