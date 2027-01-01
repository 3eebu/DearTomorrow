import type { ShelfRequest, ShelfResult } from './book-storage.worker';
import { bookShelfEntry, type BookShelfEntry } from './book-shelf';
import { loadLibrary, saveLibrary } from './memory-book-storage';

function fullBook(entry:BookShelfEntry) {
  if (!entry.document) throw new Error('This book could not be opened.');
  return entry.document;
}

export function guestBooks() {
  let worker:Worker | undefined;
  let loading: Promise<BookShelfEntry[]> | undefined;
  function request(data:ShelfRequest) {
    const target=worker!;
    return new Promise<ShelfResult>((resolve,reject)=>{
      target.onmessage=({data}:MessageEvent<ShelfResult>)=>{
        if(data.error) reject(new Error(data.error));
        else resolve(data);
      };
      target.onerror=target.onmessageerror=()=>{
        target.terminate();
        worker=undefined;
        reject(new Error('Local book storage stopped. Please retry saving.'));
      };
      target.postMessage(data);
    });
  }
  async function load() {
    try {
      worker=new Worker(new URL('./book-storage.worker.ts',import.meta.url));
      const result=await request('load');
      return result.books!.map(bookShelfEntry);
    } catch (error) {
      // Keep real database errors visible. Fall back only when workers are unavailable.
      if(worker) throw error;
      return (await loadLibrary()).map(bookShelfEntry);
    }
  }
  return {
    loadLibrary:()=>loading ??= load().finally(()=>{loading=undefined;}),
    loadBook:async(entry:BookShelfEntry)=>fullBook(entry),
    async saveLibrary(next:BookShelfEntry[],previous:BookShelfEntry[]) {
      if (!worker) return saveLibrary(next.map(fullBook),previous.map(fullBook));
      const positions=new Map(previous.map((book,i)=>[book,i]));
      await request(next.map(book=>positions.get(book) ?? fullBook(book)));
    },
    close:()=>worker?.terminate(),
  };
}
