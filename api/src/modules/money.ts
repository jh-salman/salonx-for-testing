export function dollarsFromCents(n?: number | null): number {
  return n == null ? 0 : Math.round(n / 100);
}

export function centsFromDollars(n: number): number {
  return Math.round(n * 100);
}
