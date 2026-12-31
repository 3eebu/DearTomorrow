import { CLIP_BYTES, readClip } from './book-clips';
import { uid, validateBook, type MemoryBookDocument } from './memory-books';
import { pruneVoiceAssets } from './studio-document';
import { wrapBook } from './wrapped-book';

// Re-encode both tracks. Copying compressed packets can expose material from
// before the in-point because video decoders need the preceding keyframe.
async function cutFilm(data:string,start:number,end?:number) {
  const {BlobSource,BufferTarget,Conversion,Input,MP4,Mp4OutputFormat,Output,WEBM,WebMOutputFormat}=await import('mediabunny');
  const input=new Input({source:new BlobSource(await (await fetch(data)).blob()),formats:[MP4,WEBM]});
  try {
    const audio=await input.getPrimaryAudioTrack();
    if (!await input.getPrimaryVideoTrack()) throw Error();
    for (const webm of [false,true]) {
      const target=new BufferTarget();
      const output=new Output({target,format:webm ? new WebMOutputFormat() : new Mp4OutputFormat({fastStart:false})});
      const conversion=await Conversion.init({
        input,output,tracks:'primary',trim:{start,end},tags:{},showWarnings:false,
        video:{forceTranscode:true,codec:webm?'vp9':'avc',bitrate:1_600_000},
        audio:{forceTranscode:true,codec:webm?'opus':'aac',bitrate:128_000},
      });
      if (!conversion.isValid || !conversion.utilizedTracks.some(t=>t.isVideoTrack()) ||
          (audio && !conversion.utilizedTracks.some(t=>t.isAudioTrack()))) continue;
      target.on('write',({end:offset})=>{ if(offset>CLIP_BYTES)void conversion.cancel().catch(()=>{}); });
      await conversion.execute();
      if (!target.buffer || target.buffer.byteLength>CLIP_BYTES) throw Error();
      const file=new File([target.buffer],'scene.'+(webm?'webm':'mp4'),{type:webm?'video/webm':'video/mp4'});
      return await readClip(file,true);
    }
    throw Error();
  } finally { input.dispose(); }
}

// wrapBook creates fresh element objects. Shared originals remain intact in
// the editable book and are retained in the gift only for an explicit full cut.
export async function prepareGift(source:MemoryBookDocument,progress:(message:string)=>void) {
  const gift=wrapBook(source);
  const book=gift.book;
  const pages=[...book.pages,...Object.values(book.cover.design?.surfaces??{})];
  const cuts=new Map<string,string>();
  for (const element of pages.flatMap(page=>page.elements)) {
    const {film,clipId}=element;
    if (!film || !clipId || (film.start===0 && film.end===undefined)) continue;
    const key=JSON.stringify([clipId,film.start,film.end]);
    let id=cuts.get(key);
    if (!id) {
      progress('Preparing “'+(element.text||'Film')+'”…');
      let data:string;
      try { data=await cutFilm(book.clips![clipId],film.start,film.end); }
      catch { throw Error('Couldn’t make a trimmed copy of “'+(element.text||'Film')+'”. Try a shorter selection or a browser with video encoding. Nothing was shared.'); }
      id=uid();
      cuts.set(key,id);
      book.clips={...book.clips,[id]:data};
    }
    element.clipId=id;
    const poster=film.poster!==undefined && film.poster>=film.start && (film.end===undefined || film.poster<film.end)
      ? film.poster-film.start : 0;
    element.film={caption:film.caption,start:0,poster};
  }
  return {...gift,book:validateBook(pruneVoiceAssets(book))};
}
