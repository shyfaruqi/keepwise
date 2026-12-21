import Picker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform } from 'react-native';
import { fmtLong, fromISO, toISO } from '../core/dates';
import { Btn, T } from './kit';
export type DateProps = { label: string; value: string; onChange: (s: string) => void; min?: string; max?: string };
export function DateField({ label, value, onChange, min, max }: DateProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <T muted>{label}</T>
      <Btn kind="secondary" title={fmtLong(value)} onPress={() => setOpen(!open)} />
      {open && (
        <Picker
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          value={fromISO(value)}
          minimumDate={min ? fromISO(min) : undefined}
          maximumDate={max ? fromISO(max) : undefined}
          onDismiss={() => setOpen(false)}
          onValueChange={(_, date) => {
            setOpen(false);
            onChange(toISO(date));
          }}
        />
      )}
    </>
  );
}
