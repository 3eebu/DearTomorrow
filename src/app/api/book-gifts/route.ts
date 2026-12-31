import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { account, privateStorage } from '@/lib/accounts/server';
import { appOrigin, matchesHostedOrigin } from '@/lib/accounts/config';
import { boundedBytes } from '@/lib/accounts/request-body';
import { uuidPattern } from '@/lib/accounts/documents';
import { cloudChunkBytes } from '@/lib/accounts/cloud-transport';
import { LIMITS } from '@/lib/memory-books';
import { unwrapBook } from '@/lib/wrapped-book';

type Store = NonNullable<ReturnType<typeof privateStorage>>;
const headers = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const reply = (body:unknown,status=200)=>NextResponse.json(body,{headers,status});
const failure = (error:string,status=400)=>reply({error},status);
const unavailable = ()=>failure('Gift links are temporarily unavailable. Please try again.',503);
const missing = ()=>failure('This gift link has expired or been turned off. Ask the sender for a new link.',404);
const maxBytes = LIMITS.projectBytes+1024;

function derive(password:string,salt:string) {
  return new Promise<Buffer>((resolve,reject)=>{
    scrypt(password,salt,32,{N:32768,r:8,p:2,maxmem:64*1024*1024},(err,key)=>err?reject(err):resolve(key));
  });
}

async function openGift(store:Store,link:string,password:string) {
  const {data,error}=await store.rpc('dt_book_gift_access',{link,attempt:!!password});
  if (error) return unavailable();
  if (!data) return missing();
  if (data.limited) return failure('Too many attempts. Try again in five minutes.',429);
  if (data.locked) return reply({locked:true});
  if (data.verifier) {
    const [salt,hash]=data.verifier.split('.');
    if (!password || !timingSafeEqual(await derive(password,salt),Buffer.from(hash,'hex'))) {
      return failure('That password didn’t match. Please try again.',403);
    }
  }
  // Keep every database read below the transport limit. Recheck access
  // on each part, even for an in-progress request.
  let ordinal=0;
  const stream=new ReadableStream<Uint8Array>({
    async pull(controller) {
      const result=await store.rpc('dt_book_gift_part',{link,ordinal});
      if (result.error || !result.data) { controller.error(Error('Gift unavailable')); return; }
      controller.enqueue(Buffer.from(result.data,'base64'));
      if (++ordinal===data.parts) controller.close();
    },
  });
  return new Response(stream,{headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
}

async function publish(store:Store,actor:string,transfer:string,parts:number,days:number,password:string) {
  if (!uuidPattern.test(transfer) || !Number.isInteger(parts) || parts<2 || parts>Math.ceil(maxBytes/cloudChunkBytes)
      || ![0,1,7,30,90].includes(days)) return failure('Invalid gift settings.');
  if (password && password.trim().length<8) return failure('Use at least eight characters for the password.');
  const chunks:Buffer[]=[];
  let length=0;
  for (let first=0;first<parts;first+=4) {
    const rows=await Promise.all(Array.from({length:Math.min(4,parts-first)},(_,i)=>
      store.rpc('dt_read_cloud_chunk',{actor,transfer,parts,ordinal:first+i})));
    for (const row of rows) {
      if (row.error) return unavailable();
      if (typeof row.data!=='string') return failure('Upload incomplete. Please create the link again.',409);
      const bytes=Buffer.from(row.data,'base64');
      length+=bytes.length;
      if (length>maxBytes) return failure('This gift exceeds the 30 MB limit.',413);
      chunks.push(bytes);
    }
  }
  let label:string;
  try {
    const book=unwrapBook(JSON.parse(Buffer.concat(chunks).toString('utf8')));
    const surfaces=Object.values(book.cover.design?.surfaces ?? {});
    if (book.templates?.length || [...book.pages,...surfaces].some(p=>p.elements.some(e=>
      e.hidden || e.opacity===0 || (e.film && (e.film.start!==0 || e.film.end!==undefined))))) {
      return failure('Finish preparing the gift before sharing it.');
    }
    label=book.title.trim() || 'Adventure Book';
  } catch { return failure('This gift could not be verified. Check your book and try again.'); }
  const digests=chunks.map(b=>createHash('sha256').update(b).digest('hex'));
  const salt=randomBytes(16).toString('hex');
  const passcode=password ? salt+'.'+(await derive(password,salt)).toString('hex') : null;
  const {data,error}=await store.rpc('dt_publish_book_gift',{actor,transfer,digests,label,days,passcode});
  if (error?.code==='54000') return failure('You have ten active gifts. Turn off an old link first.',409);
  if (error || !data) return unavailable();
  return reply({token:data});
}

export async function POST(request:Request) {
  if (!matchesHostedOrigin(request.headers.get('host')) || request.headers.get('origin')!==appOrigin())
    return failure('Open this link on Dear Tomorrow.',403);
  let input:Record<string,unknown>;
  try { input=JSON.parse((await boundedBytes(request,4096)).toString('utf8')); }
  catch {return failure('Invalid request.');}
  const {action,token,transfer,parts,days,password=''}=input??{};
  if (typeof password!=='string'||password.length>128) return failure('Use a password of up to 128 characters.');
  const store=privateStorage();
  if (!store) return unavailable();
  if (action==='open') return typeof token==='string' && uuidPattern.test(token) ? openGift(store,token,password) : missing();
  const session=await account();
  if (!session) return failure('Sign in to create and manage gift links.',401);
  const actor=session.user.id;
  if (action!=='list' && request.headers.get('x-dear-account')!==actor)
    return failure('Your account has changed. Reload before sharing.',409);
  if (action==='publish' && typeof transfer==='string' && typeof parts==='number' && typeof days==='number')
    return publish(store,actor,transfer,parts,days,password);
  if (action==='list' || (action==='revoke' && typeof token==='string' && uuidPattern.test(token))) {
    const {data,error}=await store.rpc('dt_manage_book_gifts',{actor,remove_token:action==='list'?null:token});
    if (error || !Array.isArray(data)) return unavailable();
    return reply({owner:actor,links:data});
  }
  return failure('Invalid request.');
}
