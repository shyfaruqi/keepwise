/** Decimal amounts cross the UI / v1 file boundary. Accumulate only integer cents. */
export const cents = (amount: number) => Math.round(amount * 100);
export const dollars = (minor: number) => minor / 100;
export const total = (values: number[]) => dollars(values.reduce((sum, n) => sum + cents(n), 0));
export function validMoney(text: string, negative = false) {
  const value = text.trim().replace(/^\$/, '');
  return (
    /^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?$/.test(value) &&
    (negative || !value.startsWith('-')) &&
    Math.abs(Number(value.replaceAll(',', ''))) < 1e10
  );
}
