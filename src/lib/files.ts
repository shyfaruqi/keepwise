// Phone version: write the file, then open the share sheet so you can save it to iCloud Drive,
// Google Drive, Files, email it, or open it in Excel.
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function saveFile(name: string, content: string | Uint8Array, mimeType: string): Promise<void> {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  await f.write(content);
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is unavailable on this device.');
  {
    await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: `Save ${name}` });
  }
}

export async function pickTextFile(): Promise<string | null> {
  const res = await File.pickFileAsync();
  if (res.canceled || !res.result) return null;
  return await res.result.text();
}
