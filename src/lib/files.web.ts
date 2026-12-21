// Browser and desktop version: download the file, and use a file input to open one.
export async function saveFile(name: string, content: string | Uint8Array, mimeType: string): Promise<void> {
  const blob = new Blob([content as BlobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function pickTextFile(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.oncancel = () => resolve(null);
    input.onchange = async () => {
      const f = input.files?.[0];
      try {
        resolve(f ? await f.text() : null);
      } catch (error) {
        reject(error);
      }
    };
    input.click();
  });
}
