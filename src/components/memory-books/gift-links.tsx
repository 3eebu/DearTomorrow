'use client';

import {useEffect,useState} from 'react';
import {withCloudUpload} from '@/lib/accounts/cloud-client';
import {giftAddress,giftRequest,SignInRequired,type GiftList} from '@/lib/gift-links';
import {prepareGift} from '@/lib/gift-media';
import {defaultGift} from '@/lib/book-gift';
import type {MemoryBookDocument} from '@/lib/memory-books';
import shared from './memory-books.module.css';
import s from './gift-file.module.css';

function date(value:string) {
  return new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
}

export function GiftLinks({book,onPreparing,expectedOwner}:{
  book?:MemoryBookDocument; onPreparing?:(busy:boolean)=>void; expectedOwner?:string;
}) {
  const [library,setLibrary]=useState<GiftList>();
  const [guest,setGuest]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [days,setDays]=useState(30);
  const [password,setPassword]=useState('');
  const [address,setAddress]=useState('');
  const [published,setPublished]=useState<{address:string;wrapping:string}>();
  const wrapping=JSON.stringify(book?.gift ?? defaultGift);
  const changed=published?.address===address && published.wrapping!==wrapping;
  const [confirm,setConfirm]=useState('');
  const [attempt,setAttempt]=useState(0);
  const selected=library?.links.find(link=>giftAddress(link.token)===address);

  function report(err:unknown) {
    if (err instanceof SignInRequired) {setLibrary(undefined);setGuest(true);setAddress('');setPassword('');return;}
    setError(err instanceof Error ? err.message : 'Please try again.');
  }
  useEffect(()=>{
    const controller=new AbortController();
    giftRequest<GiftList>({action:'list'},undefined,controller.signal).then(result=>{
      if (expectedOwner && expectedOwner!==result.owner) throw Error('Your account has changed. Reopen this book from My Space.');
      if (!controller.signal.aborted) {setLibrary(result);setGuest(false);setError('');}
    }).catch(err=>{if(!controller.signal.aborted)report(err);});
    return ()=>controller.abort();
  },[attempt,expectedOwner]);

  async function copy(url:string) {
    setAddress(url);
    try {await navigator.clipboard.writeText(url);setNotice('Link copied.');}
    catch {setNotice('Select the address above to copy it.');}
  }
  async function prepare(hosted:boolean) {
    if (!book || busy || (hosted && !library)) return;
    onPreparing?.(true);
    setBusy(true);setNotice('Wrapping your book…');setError('');setAddress('');setConfirm('');
    try {
      const gift=await prepareGift(book,setNotice);
      const file=new Blob([JSON.stringify(gift)],{type:'application/octet-stream'});
      if (hosted && library) {
        setNotice('Creating your link…');
        const {owner}=library;
        const result=await withCloudUpload(owner,file,(transfer,parts)=>
          giftRequest<{token:string}>({action:'publish',transfer,parts,days,password},owner));
        const url=giftAddress(result.token);
        setPublished({address:url,wrapping});
        setAddress(url);
        setNotice('');
        setPassword('');
        setAttempt(n=>n+1);
      } else {
        const link=document.createElement('a');
        link.href=URL.createObjectURL(file);
        link.download=(book.title.replace(/[^\p{L}\p{N} -]/gu,'').trim().slice(0,70)||'For you')+'.dtgift';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        setNotice('Send the downloaded file and the file reader address together.');
      }
    } catch (err) {setNotice('');report(err);}
    finally {setBusy(false);onPreparing?.(false);}
  }
  async function revoke(token:string) {
    if (!library) return;
    setBusy(true);setError('');setNotice('');
    try {
      setLibrary(await giftRequest<GiftList>({action:'revoke',token},library.owner));
      if(address===giftAddress(token)) setAddress('');
      setConfirm('');setNotice('Link turned off. Future visits will be blocked.');
    } catch(err) {report(err);}
    finally {setBusy(false);}
  }

  const fileOptions=book && <div className={s.file}>
    <h3>{guest?'Send a wrapped file':'Give a file instead'}</h3>
    <p>Send the .dtgift file with the <a target="_blank" rel="noopener" href="/memory-books/gift">reader address</a>. Anyone with the file can open it without a password. Files never expire.</p>
    <button className={guest?shared.primary:undefined} disabled={busy} onClick={()=>prepare(false)}>Download wrapped book</button>
    <button disabled={busy} onClick={async()=>{
      const url=new URL('/memory-books/gift',location.origin).href;
      try { await navigator.clipboard.writeText(url); setNotice('File reader address copied. Attach the file too.'); }
      catch { setNotice(url); }
    }}>Copy file reader address</button>
  </div>;
  return <section id="gift-sharing" tabIndex={-1} className={s.send} aria-label="Gift sharing">
    {book && <h2>Give them a book</h2>}
    {guest ? <>
      {fileOptions}
      {notice && <p role="status">{notice}</p>}
      {book && <h3 className={s.linkHeading}>Share by link</h3>}
      <p>Sign in to create and manage links. Your recipient can read without an account.</p>
      <a href="/login" target="_blank" rel="noopener">Sign in ↗</a>
      <button onClick={()=>{setGuest(false);setAttempt(n=>n+1);}}>I’ve signed in</button>
    </> : !library ? error ? <button onClick={()=>setAttempt(n=>n+1)}>Retry connection</button> : <p>Checking gift links…</p> :
      book && !address && <form onSubmit={ev=>{ev.preventDefault();void prepare(true);}}>
        <p>Share a snapshot of this edition. Future edits stay in your library.</p>
        <div className={s.settings}>
          <label>Link expires<select value={days} disabled={busy} onChange={ev=>setDays(Number(ev.target.value))}>
            <option value="1">In 24 hours</option><option value="7">In 7 days</option><option value="30">In 30 days</option>
            <option value="90">In 90 days</option><option value="0">When I turn it off</option>
          </select></label>
          <label>Password (optional)<input type="password" autoComplete="new-password" value={password} disabled={busy}
            minLength={8} maxLength={128} placeholder="At least 8 characters" onChange={ev=>setPassword(ev.target.value)}/></label>
        </div>
        <p>{password?'Keep the password somewhere safe.':'Anyone with the link can read and save a copy.'} Turning off a link can’t recall past copies.</p>
        <button type="submit" className={shared.primary} disabled={busy || library.links.length>=10}>Create gift link</button>
        {library.links.length>=10 && <p>Turn off an old link to make room for a new one.</p>}
      </form>}
    {address && <>
      {selected && <p><strong>{selected.title}</strong><br/>{selected.locked?'Password required':'Anyone with the link'} · {selected.expires?'Expires '+date(selected.expires):'No expiry'}</p>}
      {changed ? <p role="status">This link still opens the previous wrapping. Prepare another link to share your changes.</p> :
        selected && !notice && <p role="status">{selected.locked?'Link ready. Send the password separately.':'Link ready to share.'}</p>}
      <div className={s.address}>
      <input readOnly aria-label="Gift link" value={address} onFocus={ev=>ev.target.select()}/>
      <button className={shared.primary} onClick={()=>copy(address)}>Copy link</button>
      <a href={address} target="_blank" rel="noopener">Open gift ↗</a>
      </div>
      {book && <button disabled={busy} onClick={()=>{setAddress('');setNotice('');setPassword('');}}>Prepare another link</button>}
    </>}
    {!guest && notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {library && <details className={s.list} open={!book}>
      <summary>My active links ({library.links.length})</summary>
      {!library.links.length && <p>You have no active gift links.</p>}
      {library.links.map(link=><div key={link.token}>
        <strong>{link.title}</strong>
        <p>Created {date(link.created)} · {link.locked?'Password required':'Anyone with the link'}<br/>
          {link.expires?'Expires '+date(link.expires):'No expiry'}</p>
        {confirm===link.token ? <>
          <p>Turn off this link for everyone? This cannot be undone.</p>
          <button disabled={busy} onClick={()=>revoke(link.token)}>Turn off permanently</button>
          <button disabled={busy} onClick={()=>setConfirm('')}>Cancel</button>
        </> : <>
          <button disabled={busy} onClick={()=>copy(giftAddress(link.token))}>Copy this link</button>
          <button disabled={busy} onClick={()=>setConfirm(link.token)}>Turn off</button>
        </>}
      </div>)}
    </details>}
    {!guest && fileOptions}
  </section>;
}
