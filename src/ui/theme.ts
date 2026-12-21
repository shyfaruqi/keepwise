// "Noir" brand look from the mockup.
export const C = {
  bg: '#121313',
  surface: '#1C1D1D',
  line: '#2A2C2C',
  text: '#FAF7EF',
  muted: '#A9A497',
  gold: '#D9B783',
  goldSoft: 'rgba(217,183,131,0.14)',
  green: '#9CCFA4',
  red: '#E8907E',
  onGold: '#1A1B1B',
};

export const F = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

/** Screens wider than this get the desktop layout (sidebar, two columns). */
export const WIDE = 900;

export function money(n: number, opts: { sign?: boolean; cents?: boolean } = {}): string {
  const abs = Math.abs(n);
  const showCents = opts.cents ?? Math.round(abs * 100) % 100 !== 0;
  const s = abs.toLocaleString('en-US', { minimumFractionDigits: showCents ? 2 : 0, maximumFractionDigits: showCents ? 2 : 0 });
  if (n < 0) return `−$${s}`;
  return `${opts.sign ? '+' : ''}$${s}`;
}

export function parseMoney(s: string): number {
  const n = Number(String(s).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}
