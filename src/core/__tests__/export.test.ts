import { describe, expect, it } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { buildWorkbook, backupJson, parseBackup, workbookSheets } from '../exporter';
import { sampleData } from '../sample';

describe('exports', () => {
  const data = sampleData('2026-12-19');
  it('writes a workbook with seven tabs that Excel can open', () => {
    const files = unzipSync(buildWorkbook(data));
    expect(Object.keys(files)).toContain('xl/workbook.xml');
    expect(strFromU8(files['xl/workbook.xml'])).toContain('Card payments');
    expect(workbookSheets(data)).toHaveLength(7);
  });
  it('round-trips the JSON backup', () => {
    expect(parseBackup(backupJson(data))).toEqual(data);
  });
  it('refuses a file that is not a backup', () => {
    expect(() => parseBackup('{"hello":1}')).toThrow(/not a Keepwise backup/);
  });
});
