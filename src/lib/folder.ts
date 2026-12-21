export type Folder = {
  name: string;
  list: () => Promise<string[]>;
  read: (name: string) => Promise<string>;
  write: (text: string) => Promise<void>;
};
export const canConnect = false;
export async function connect(): Promise<Folder> {
  throw new Error('Use the system file picker.');
}
