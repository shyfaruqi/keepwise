import type { Folder } from './folder';
interface Directory {
  name: string;
  keys(): AsyncIterable<string>;
  getFileHandle: (name: string, options?: { create: boolean }) => Promise<FileSystemFileHandle>;
}
const browser = window as Window & { showDirectoryPicker?: (options: { mode: 'readwrite' }) => Promise<Directory> };
export const canConnect = !!browser.showDirectoryPicker;

export async function connect(): Promise<Folder> {
  const directory = await browser.showDirectoryPicker!({ mode: 'readwrite' });
  return {
    name: directory.name,
    async list() {
      const names: string[] = [];
      for await (const name of directory.keys()) if (/^(?:Mirva|Keepwise)-.*\.json$/.test(name)) names.push(name);
      return names.sort((a, b) => b.slice(b.indexOf('-') + 1).localeCompare(a.slice(a.indexOf('-') + 1)));
    },
    async read(name) {
      const handle = await directory.getFileHandle(name);
      return (await handle.getFile()).text();
    },
    async write(body) {
      // An independent file per revision avoids last-writer-wins across offline devices.
      const name = 'Mirva-' + new Date().toISOString().replaceAll(':', '-') + '-' + crypto.randomUUID() + '.json';
      const file = await directory.getFileHandle(name, { create: true });
      const writer = await file.createWritable();
      await writer.write(body);
      await writer.close();
    },
  };
}
