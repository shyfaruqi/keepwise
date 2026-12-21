import type { DateProps } from './DateField';
import { C } from './theme';
export function DateField({ label, value, onChange, min, max }: DateProps) {
  return (
    <label style={{ color: C.muted, fontSize: 14 }}>
      {label}
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => {
          if (e.target.value && e.target.validity.valid) onChange(e.target.value);
        }}
        style={{
          display: 'block',
          boxSizing: 'border-box',
          width: '100%',
          colorScheme: 'dark',
          background: C.surface,
          color: C.text,
          font: 'inherit',
          padding: 14,
          borderRadius: 12,
          border: '1px solid ' + C.line,
          marginTop: 6,
        }}
      />
    </label>
  );
}
