import { loadLibrary, saveLibrary } from './memory-book-storage';
import type { MemoryBookDocument } from './memory-books';

// One worker per guest library. Saves arrive in order from BookLibrary's queue.
// A number refers to the last committed shelf, never an in-flight draft.
let saved: MemoryBookDocument[] = [];
export type ShelfRequest = 'load' | (number | MemoryBookDocument)[];
export type ShelfResult = {books?:MemoryBookDocument[]; error?:string};

self.onmessage = async ({data}: MessageEvent<ShelfRequest>) => {
  try {
    if (data === 'load') {
      saved = await loadLibrary();
      self.postMessage({books:saved});
      return;
    }
    const next = data.map(item=>typeof item === 'number' ? saved[item] : item);
    await saveLibrary(next, saved);
    saved = next;
    self.postMessage({});
  } catch (error) {
    self.postMessage({error:error instanceof Error ? error.message : 'Unable to access your local books.'});
  }
};
