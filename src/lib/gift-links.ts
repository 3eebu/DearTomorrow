export type GiftLink={token:string;title:string;created:string;expires:string|null;locked:boolean};
export type GiftList={owner:string;links:GiftLink[]};

export async function giftRequest<T>(fields:Record<string,unknown>,owner?:string,signal?:AbortSignal):Promise<T> {
  const response=await fetch('/api/book-gifts',{method:'POST',cache:'no-store',signal,
    credentials:fields.action==='open'?'omit':'same-origin',
    headers:{'Content-Type':'application/json',...(owner && {'X-Dear-Account':owner})},
    body:JSON.stringify(fields)});
  const value=await response.json().catch(()=>null);
  if (response.status===401) throw new SignInRequired();
  if (!response.ok || !value) throw Error(value?.error || 'Couldn’t load this gift. Check your connection and retry.');
  return value as T;
}
export class SignInRequired extends Error {}

export function giftAddress(token:string) {
  return new URL('/memory-books/gift#gift='+token,location.origin).href;
}
