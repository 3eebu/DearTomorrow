import { useMemo, useState } from 'react';
import { StationeryDialog } from '@/components/stationery-dialog';
import { adventures, guidedLayout, templateCover, templatePages, type AdventureTemplate } from '@/lib/adventure-templates';
import type { MemoryBookDocument } from '@/lib/memory-books';
import { ValleyCover } from './valley-cover';
import { PageContent } from './page-content';
import s from './template-picker.module.css';

type Props = {
  current?:AdventureTemplate;
  seed:MemoryBookDocument;
  close:()=>void;
  choose:(template?:AdventureTemplate)=>void;
};

export function TemplatePicker({current,seed,close,choose}:Props) {
  const [selected,select]=useState(current??adventures[0]);
  const [spread,setSpread]=useState(1);
  const sample=useMemo(()=>({...seed,...templatePages(selected,1.25)}),[selected,seed]);
  const last=sample.pages.length-2;
  return <StationeryDialog title="Book templates" size="wide" className={s.gallery}
    dismissOnBackdrop onClose={close} closeLabel="Close templates">
    <div role="group" aria-label="Book templates" className={s.books}>
      {adventures.map(theme=><button type="button" key={theme.occasion} aria-pressed={theme===selected}
        onClick={()=>{select(theme);setSpread(1);}}>
        <span className={s.binding} aria-hidden>
          <ValleyCover book={{title:theme.title,subtitle:'',cover:templateCover(theme)}}/>
        </span>
        {theme.occasion}
      </button>)}
    </div>
    <div className={s.sampler}>
      <div>
        <div className={s.spread} aria-hidden>
          {sample.pages.slice(spread,spread+2).map(page=>{
            const photo=page.deskGuide?.layout==='photo';
            const {writing}=guidedLayout(1.25,photo);
            return <div className={s.leaf} key={page.id}>
              <PageContent book={sample} page={page}/>
              {photo && <span className={s.mount}>Your photograph</span>}
              <i style={{top:writing.y+'%',height:writing.height+'%'}}>{page.deskGuide?.prompt}</i>
            </div>;
          })}
        </div>
        <div className={s.turn}>
          <button type="button" disabled={spread===1} aria-label="Previous sample spread" onClick={()=>setSpread(spread-2)}>←</button>
          <span aria-live="polite">Pages {spread+1}–{spread+2} of {sample.pages.length}</span>
          <button type="button" disabled={spread===last} aria-label="Next sample spread" onClick={()=>setSpread(spread+2)}>→</button>
        </div>
      </div>
      <div className={s.details}>
        <div aria-live="polite">
          <h3>{selected.title}</h3>
          <p>Four photo pages and three letters. The writing prompts stay at your desk.</p>
          <span className={s.spoken}>{sample.pages[spread].deskGuide?.prompt} {sample.pages[spread+1].deskGuide?.prompt}</span>
        </div>
        <button className={s.use} type="button" onClick={()=>choose(selected)}>Use template</button>
        <button type="button" onClick={()=>choose(undefined)}>Start without a template</button>
      </div>
    </div>
  </StationeryDialog>;
}
