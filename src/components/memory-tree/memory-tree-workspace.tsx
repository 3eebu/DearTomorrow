'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {cloudTrees} from '@/lib/accounts/cloud-client';
import type {CloudScope} from '@/lib/accounts/documents';
import { MAX_TREES, chronological, displayDay, findMemories, localDay, newTree, nextAnniversary, putMemory, removeChapter, stage, treeIsFull, validDay,
  type Chapter, type Grove, type Memory, type MemoryInput, type Settings, type Tree, type View } from '@/lib/memory-tree';
import { downloadTree, importTree, loadGarden, saveGarden, type SavedGrove } from '@/lib/memory-tree-storage';
import { blankMemory, ChaptersForm, GardenDialog, SettingsForm } from './tree-dialogs';
import { MemoryComposer } from './memory-composer';
import { Calendar, MemoryIndex, MemoryRows, RelationshipNotes, exampleTree, seedling, useMemoryPhotos, type PhotoSource } from './tree-journal';
import { TreeStage, type Focus, type LeafOrigin } from './tree-stage';
import { MemoryScroll } from './memory-scroll';
import { Landscape } from './landscape';
import { Sprig, TreeIcon } from './tree-icons';
import './memory-tree.css';
import './garden.css';
import './journal.css';

const errorMessage=(error:unknown)=>error instanceof Error?error.message:'The change could not be saved.';
type DialogMode='plant'|'appearance'|'chapters'|'memory'|'delete';
type Commit=(tree:Tree)=>Promise<boolean>;
export default function MemoryTreeWorkspace({scope,environmentStudio=false,exampleCount=0}:{scope?:CloudScope;environmentStudio?:boolean;exampleCount?:number}={}){
  const cloudStore=useMemo(()=>scope?cloudTrees(scope):null,[scope]);
  const store=cloudStore??{loadGarden,saveGarden};
  const example=useMemo(()=>exampleTree(exampleCount),[exampleCount]);
  const [saved,setSaved]=useState<SavedGrove|null>(null),[demo,setDemo]=useState(exampleCount>0),[loading,setLoading]=useState(true);
  const [error,setError]=useState(''),[draft,setDraft]=useState<Tree|null>(null),[busy,setBusy]=useState(false);
  const [startupFocus,setStartupFocus]=useState<Focus|null>(null);
  const pending=useRef(false),snapshot=useRef<SavedGrove|null>(null),fileInput=useRef<HTMLInputElement>(null);
  function show(records:SavedGrove){snapshot.current=records;setSaved(records);}
  useEffect(()=>{
    let current=true;
    (cloudStore?.loadGarden()??loadGarden()).then(records=>{if(current)show(records);},failure=>{if(current)setError(errorMessage(failure));})
      .finally(()=>{if(current)setLoading(false);});
    return()=>{current=false;};
  },[cloudStore]);
  const active=saved?.grove.trees.find(t=>t.id===saved.grove.activeId);
  async function transact(change:(grove:Grove)=>Grove,backup?:Tree){
    if(pending.current||!snapshot.current)return false;
    pending.current=true;setBusy(true);setError('');
    const records=snapshot.current;
    try{
      const proposed=change(records.grove);
      const committed=await store.saveGarden(proposed,records.revision);
      show({revision:committed.revision,grove:proposed});setDraft(null);return true;
    }catch(failure){setError(errorMessage(failure));if(backup)setDraft(backup);return false;}
    finally{pending.current=false;setBusy(false);}
  }
  const commit:Commit=tree=>transact(grove=>{
    const exists=grove.trees.some(item=>item.id===tree.id);
    if(!exists&&grove.trees.length>=MAX_TREES)throw new Error('This browser can keep up to eight trees.');
    return {...grove,activeId:tree.id,trees:exists?grove.trees.map(t=>t.id===tree.id?tree:t):[...grove.trees,tree]};
  },tree);
  async function restore(file:File){
    if(!snapshot.current||pending.current)return;
    setError('');
    try{
      const backup=await importTree(file);
      if(await commit({...backup,id:crypto.randomUUID()})){setDemo(false);setStartupFocus(null);}
    }catch(failure){setError(errorMessage(failure));}
  }
  const tree=demo?example:active??seedling;
  const welcome=!loading&&!demo&&!active&&!environmentStudio;
  const photoSource=useMemo(()=>{
    if(!cloudStore||!saved||!active||demo)return undefined;
    const revision=saved.revision;
    return {
      has:(memory:string)=>cloudStore.hasPhotos(active.id,memory),
      load:(memory:string)=>cloudStore.loadPhotos(active.id,memory,revision),
      prepareTree:(tree:Tree)=>cloudStore.prepareTree(tree,revision),
    };
  },[cloudStore,saved,active,demo]);
  return <section id="memory-tree" className="mt-workspace" data-welcome={welcome} aria-labelledby="mt-tree-title">
    {busy&&scope&&<p className="mt-status" role="status">Syncing your tree…</p>}
    {!demo&&saved&&<input ref={fileInput} hidden type="file" accept=".json,application/json" aria-label="Import Memory Tree backup"
      onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void restore(file);}}/>}
    {loading?<p className="mt-status" role="status">Opening your Memory Tree…</p>:
      <TreeExperience key={tree.id} tree={tree} demo={demo} planted={!!active&&!demo} editable={!demo&&!!saved} busy={busy} environmentStudio={environmentStudio} cloud={!!scope}
        error={error} draft={draft} commit={commit} initialFocus={startupFocus} onError={setError} photoSource={photoSource}
        gardenFull={saved?.grove.trees.length===MAX_TREES}
        exampleAction={<button className="mt-example-link" onClick={()=>{setDemo(!demo);setStartupFocus(null);}}>
          {demo?<><TreeIcon name="back" size={16}/>Back to my tree</>:'Explore the example'}</button>}
        treeActions={!demo&&saved&&<>
          <button disabled={busy} onClick={()=>fileInput.current?.click()}>Import backup</button>
          {saved.grove.trees.length>1&&<label>Saved tree<select aria-label="Choose a saved tree" disabled={busy} value={saved.grove.activeId}
            onChange={e=>{const activeId=e.target.value;setStartupFocus(null);void transact(grove=>({...grove,activeId}));}}>
            {saved.grove.trees.map(t=><option value={t.id} key={t.id}>{t.settings.name||'Our Memory Tree'}</option>)}
          </select></label>}
        </>}
        onPlant={async settings=>{const planted=newTree(settings);if(await commit(planted)){setStartupFocus({id:'seed',grow:true});return true;}return false;}}/>}
  </section>;
}

export function SharedTree({tree}:{tree:Tree}) {
  return <section className="mt-workspace" aria-label="Shared Memory Tree">
    <TreeExperience tree={tree} planted demo={false} editable={false} busy={false} error="" draft={null}
      commit={async()=>false} initialFocus={null} onError={()=>{}} onPlant={async()=>false} exampleAction={null} treeActions={null}/>
  </section>;
}

function TreeExperience({tree,demo,planted,editable,busy,error,draft,commit,initialFocus,onError,onPlant,exampleAction,treeActions,environmentStudio=false,cloud=false,photoSource,gardenFull}:{
  gardenFull?:boolean;
  tree:Tree;demo:boolean;planted:boolean;editable:boolean;busy:boolean;error:string;draft:Tree|null;commit:Commit;
  initialFocus:Focus|null;onError:(s:string)=>void;onPlant:(s:Settings)=>Promise<boolean>;
  exampleAction:ReactNode;treeActions:ReactNode;environmentStudio?:boolean;cloud?:boolean;photoSource?:PhotoSource;
}){
  const [today]=useState(localDay);
  const ordered=useMemo(()=>chronological(tree.memories),[tree.memories]);
  const full=treeIsFull(tree);
  const [view,setView]=useState<View>(tree.settings.view);
  // Landscape is a viewing choice, outside the versioned settings in every saved tree.
  const [landscape,setLandscape]=useState(environmentStudio);
  const welcome=!demo&&!planted&&!environmentStudio;
  const [scenery,setScenery]=useState(()=>{
    try {return localStorage.getItem('dt-tree-scenery')!=='off';} catch {return true;}
  });
  function toggleScenery(){
    setScenery(!scenery);
    try {localStorage.setItem('dt-tree-scenery',scenery?'off':'on');} catch { /* Session only. */ }
  }
  const screenView=landscape?'landscape':view;
  const stageAnchor=useRef<HTMLDivElement>(null),scrollToStage=useRef(false);
  useEffect(()=>{
    if(screenView==='tree'&&scrollToStage.current){
      scrollToStage.current=false;stageAnchor.current?.scrollIntoView({block:'start'});
    }
  },[screenView]);
  const [selected,setSelected]=useState(ordered[0]?.id??''),[day,setDay]=useState(ordered[0]?.date??today);
  const [month,setMonth]=useState((ordered[0]?.date??today).slice(0,7));
  const [focus,setFocus]=useState<Focus|null>(initialFocus);
  const [mode,setMode]=useState<DialogMode|null>(null),[editing,setEditing]=useState<{id?:string;input:MemoryInput}|null>(null);
  const [query,setQuery]=useState(''),[chapter,setChapter]=useState(''),[favorites,setFavorites]=useState(false),[milestones,setMilestones]=useState(false);
  const [demoPaused,setDemoPaused]=useState(false);
  type Origin=LeafOrigin|{opener:HTMLElement};
  const [reader,setReader]=useState<{origin:Origin;ids:string[];start:number}|null>(null);
  const [deleting,setDeleting]=useState<Pick<Memory,'id'|'title'>>();
  const search=useRef<HTMLInputElement>(null);
  const menu=useRef<HTMLDetailsElement>(null);
  const detail=useRef<HTMLElement>(null);
  const searching=Boolean(query.trim()||chapter||favorites||milestones);
  function resetSearch(){setQuery('');setChapter('');setFavorites(false);setMilestones(false);}
  const match=useMemo(()=>searching?findMemories(tree,query,chapter,favorites,milestones):ordered,
    [searching,tree,query,chapter,favorites,milestones,ordered]);
  const leafMatches=useMemo(()=>searching?new Set(match.map(memory=>memory.id)):null,[searching,match]);
  const inSearch=searching && view!=='calendar';
  const selection=view==='calendar'?ordered.find(m=>m.id===selected):match.find(m=>m.id===selected)??match[0];
  const activeId=selection?.id??'';
  useEffect(()=>{if(detail.current)detail.current.scrollTop=0;},[activeId]);
  const selectionIndex=selection?ordered.indexOf(selection):-1;
  const neighbors=inSearch?match:ordered;
  const position=inSearch&&selection?match.indexOf(selection):selectionIndex;
  const currentPage=useMemoryPhotos(selection,landscape?undefined:photoSource);
  const {memory:detailedSelection,photographs,waiting:waitingForPhotos}=currentPage;
  function read(memory:Memory,origin:Origin){
    // Preserve the result order, even if a favorite changes while reading.
    const pages=neighbors.includes(memory)?neighbors:ordered;
    setReader({origin,ids:pages.map(m=>m.id),start:pages.indexOf(memory)});
  }
  async function exportTree(backup:Tree,name:string){
    try {downloadTree(photoSource?await photoSource.prepareTree(backup):backup,name);}
    catch(failure){onError(errorMessage(failure));}
  }
  const inDay=(date:string)=>ordered.filter(m=>m.date===date || (m.annual&&date>=m.date&&
    nextAnniversary(m.date,date.slice(0,4)+'-01-01')===date));
  function selectDate(date:string){
    setDay(date);setMonth(date.slice(0,7));
    const memories=inDay(date);
    const memory=memories.find(m=>m.id===selected)??memories[0];
    setSelected(memory?.id??'');setFocus(memory?{id:memory.id}:null);
    return memories;
  }
  function choose(m:Memory,bringToTree=false,displayDate=m.date){
    setSelected(m.id);setDay(displayDate);setMonth(displayDate.slice(0,7));setFocus({id:m.id,reveal:bringToTree});
    if(bringToTree){
      if(screenView==='tree')stageAnchor.current?.scrollIntoView({block:'start'});
      else {scrollToStage.current=true;changeView('tree');}
    }
  }
  function readResult(memory:Memory,opener:HTMLButtonElement){
    choose(memory,false,view==='calendar'?day:memory.date);
    if(view!=='tree'||matchMedia('(max-width:850px)').matches){
      read(memory,{opener});
    }else{
      const page=detail.current;
      if(page){
        page.scrollTop=0;
        const rect=page.getBoundingClientRect();
        if(rect.top<72||rect.top>window.innerHeight*.48)page.scrollIntoView({block:'start'});
      }
    }
  }
  function findMemory(){
    function focusSearch(){
      search.current?.focus({preventScroll:true});
      search.current?.closest('.mt-index')?.scrollIntoView({block:'start'});
    }
    if(screenView==='tree'||screenView==='timeline')focusSearch();
    else {changeView('timeline');requestAnimationFrame(focusSearch);}
  }
  useEffect(()=>{
    const outside=(event:Event)=>{
      if(menu.current?.open && !menu.current.contains(event.target as Node))menu.current.open=false;
    };
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    return ()=>{
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('focusin',outside);
    };
  },[]);
  function changeView(v:View|'landscape'){
    setLandscape(v==='landscape');
    if(v==='landscape')return;
    if(view===v)return;
    setView(v);
    if(editable&&planted&&!busy)void commit({...tree,settings:{...tree.settings,view:v}});
  }
  function open(m?:Memory,duplicate=false,date=day){
    if(!planted||(!m&&full)){setMode('plant');return;}
    setEditing({id:duplicate?undefined:m?.id,input:m?{...m,title:duplicate?(m.title+' (copy)').slice(0,140):m.title}:blankMemory(view==='calendar'&&validDay(date)?date:today)});
    setMode('memory');onError('');
  }
  async function saveMemory(input:MemoryInput){
    try{
      const next=putMemory({...tree,settings:{...tree.settings,view:editing?.id?view:'tree'}},input,editing?.id);
      const saved=editing?.id?next.memories.find(m=>m.id===editing.id)!:next.memories[next.memories.length-1];
      if(await commit(next)){
        choose(saved);
        if(!editing?.id){
          resetSearch();
          setFocus({id:saved.id,grow:true});
          setLandscape(false);
          setView('tree');
        }
        return true;
      }
    }catch(failure){onError(errorMessage(failure));}
    return false;
  }
  async function saveChapters(chapters:Chapter[],nextBranch:number){
    const changed=tree.chapters.reduce((t,c)=>chapters.some(item=>item.id===c.id)?t:removeChapter(t,c.id),tree);
    if(await commit({...changed,chapters,nextBranch})){if(chapter&&!chapters.some(c=>c.id===chapter))setChapter('');setMode(null);}
  }
  async function remove(){
    if(!deleting)return;
    if(await commit({...tree,memories:tree.memories.filter(m=>m.id!==deleting.id)})){
      if(deleting.id===activeId){
        const next=ordered[selectionIndex+1]??ordered[selectionIndex-1];
        if(next)choose(next);else {setSelected('');setFocus({id:'seed'});}
      }
      setMode(null);
    }
  }
  const screenTree=demo||!editable||!planted?{...tree,settings:{...tree.settings,paused:demoPaused}}:tree;
  const calendarMemories=view==='calendar'?inDay(day):[];
  const dailyList=useRef<HTMLDivElement>(null);
  function visitDate(date:string,opener:HTMLButtonElement){
    const memories=selectDate(date);
    if(memories.length===1)read(memories[0],{opener});
    else if(!memories.length&&editable&&planted&&!busy&&!full)open(undefined,false,date);
    else if(memories.length)requestAnimationFrame(()=>{
      dailyList.current?.focus({preventScroll:true});
      dailyList.current?.scrollIntoView({block:'nearest'});
    });
  }
  function findLeaf(memory:Memory){
    setReader(null);
    if(leafMatches&&!leafMatches.has(memory.id))resetSearch();
    choose(memory,true);
  }
  function manage(memory:Memory,waiting:boolean){
    return <>
      {!full&&<button disabled={busy||waiting} onClick={()=>{setReader(null);open(memory,true);}}>Duplicate</button>}
      <button disabled={waiting}
        onClick={()=>downloadTree({version:1,memory},memory.title)}>Export memory</button>
      <button disabled={busy} onClick={()=>{setReader(null);setDeleting({id:memory.id,title:memory.title});setMode('delete');}}>Delete</button>
    </>;
  }
  const displayError=error&&<div role="alert" className="mt-error">{error}
    {draft&&<button type="button" onClick={()=>void exportTree(draft,(draft.settings.name||'Memory Tree')+' draft')}>Export draft</button>}</div>;
  return <>
    {welcome?<div className="mt-invitation">
      <h1 id="mt-tree-title">Our <em>Memory Tree.</em></h1>
      <p>Each memory you add grows a new leaf.</p>
      <div className="mt-invite-actions">
        {editable&&<button type="button" className="mt-primary" disabled={busy} onClick={()=>open()}>Plant a tree</button>}
        {exampleAction}
      </div>
      <div className="mt-import">{treeActions}</div>
    </div>:<div className="mt-toolbar" data-demo={demo}>
      <div className="mt-origin">
        <Sprig/>
        <div>
          <h1 id="mt-tree-title" title={tree.settings.name}>{tree.settings.name||'Our Memory Tree'}</h1>
          <p>{demo?'Example tree · ':null}{ordered.length.toLocaleString('en-US')} {ordered.length===1?'memory':'memories'}
            {editable&&full&&' · Tree full'}
            {!demo&&tree.settings.start&&<> · Since <time dateTime={tree.settings.start}>{displayDay(tree.settings.start)}</time></>}
          </p>
        </div>
      </div>
      <nav aria-label="Memory Tree views">{(environmentStudio||landscape?['landscape','tree','timeline','calendar'] as const:['tree','timeline','calendar'] as const).map(v=><button aria-pressed={screenView===v} key={v}
        disabled={busy} onClick={()=>changeView(v)}><TreeIcon name={v}/>{v[0].toUpperCase()+v.slice(1)}</button>)}</nav>
      <div className="mt-toolbar-actions">
        {ordered.length>0&&<button type="button" className="mt-find" onClick={findMemory} disabled={busy}
          title="Find a memory" aria-label="Find a memory"><TreeIcon name="search" size={20}/><span>Find a memory</span></button>}
        {demo&&exampleAction}
        {editable&&(full&&gardenFull?<button className="mt-primary" disabled={busy} onClick={()=>{
          if(menu.current){menu.current.open=true;menu.current.querySelector('select')?.focus();}
        }}>Switch tree</button>:<button className="mt-primary" disabled={busy} onClick={()=>open()}>
          <TreeIcon name="plus"/>{planted&&!full?'Add a memory':'Plant a tree'}</button>)}
        {(editable||(!environmentStudio&&!landscape))&&<details className="mt-menu mt-tree-menu" ref={menu} onKeyDown={event=>{
          if(event.key==='Escape'){event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus();}
        }}>
          <summary title="Tree options"><TreeIcon name="more" size={20}/><span className="mt-visually-hidden">Tree options</span></summary>
          <div className="mt-menu-actions">
            {editable&&planted&&<><button disabled={busy} onClick={e=>{e.currentTarget.closest('details')!.open=false;setMode('appearance');}}>Appearance</button>
              <button disabled={busy} onClick={e=>{e.currentTarget.closest('details')!.open=false;setMode('chapters');}}>Chapters</button>
              <button onClick={()=>void exportTree(tree,tree.settings.name||'Memory Tree')}>Export tree</button></>}
            {!environmentStudio&&!landscape&&<button onClick={e=>{e.currentTarget.closest('details')!.open=false;changeView('landscape');}}>Landscape</button>}
            {treeActions}
            {!demo&&exampleAction}
          </div>
        </details>}
      </div>
    </div>}
    {!mode&&displayError}
    {landscape&&<Landscape studio={environmentStudio} growthStage={stage(ordered.length)}/>}
    <div id="mt-tree-stage" ref={stageAnchor} hidden={screenView!=='tree'}>
      <TreeStage tree={screenTree} today={today} focus={focus} selected={activeId} planted={planted}
        preview={welcome} scenery={scenery} toggleScenery={toggleScenery}
        matches={leafMatches} onRead={opener=>{if(selection)read(selection,{opener});}}
        onChoose={(id,origin)=>{
          const memory=ordered.find(item=>item.id===id);
          if(memory){if(leafMatches&&!leafMatches.has(id))resetSearch();choose(memory);read(memory,origin);}
        }}
        onPause={()=>{if(demo||!editable||!planted)setDemoPaused(!demoPaused);
          else if(!busy)void commit({...tree,settings:{...tree.settings,paused:!tree.settings.paused}});}}/>
    </div>
      {planted&&!tree.memories.length&&screenView==='tree'&&<div className="mt-replay">
        <button className="mt-link" onClick={()=>setFocus({id:'seed',grow:true})}>Replay planting</button>
      </div>}
    <div className="mt-journal" data-view={view} hidden={landscape||(view==='tree'&&!ordered.length)}>
      <section className="mt-index" aria-label={view==='calendar'?'Calendar and day memories':'Browse memories'}>
        {view==='calendar'?<>
          <Calendar tree={tree} today={today} day={day} month={month} visitDate={visitDate} selectDay={selectDate} selectMonth={m=>selectDate(m+'-01')}/>
          <div className="mt-section-title" ref={dailyList} tabIndex={-1}><h2>{displayDay(day)}</h2>
            {editable&&planted&&!full&&<button disabled={busy} className="mt-link" onClick={()=>open()}>Add on this date</button>}</div>
          {calendarMemories.length?<MemoryRows memories={calendarMemories} selected={activeId} choose={readResult}/>:<p>No memories on this date.</p>}
        </>:<>
          <div className="mt-index-title"><h2>{view==='timeline'?'Your timeline':'Find a memory'}</h2>
            {view==='tree'&&<button className="mt-link" onClick={()=>stageAnchor.current?.scrollIntoView({block:'start'})}>
              <TreeIcon name="tree" size={16}/>Back to tree</button>}
          </div>
          {tree.memories.length>0?<><div className="mt-filters">
            <label className="mt-search"><TreeIcon name="search" size={20}/>
              <input type="search" aria-label="Search memories" ref={search} value={query} placeholder="Stories, places, dates or tags…" onChange={e=>setQuery(e.target.value)}/></label>
            <label><select aria-label="Chapter" value={chapter} onChange={e=>setChapter(e.target.value)}><option value="">All chapters</option>
              {tree.chapters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}<option value="unassigned">Unassigned</option></select></label>
            <button aria-pressed={favorites} onClick={()=>setFavorites(!favorites)}><TreeIcon name="heart" size={15}/>Favorites</button>
            <button aria-pressed={milestones} onClick={()=>setMilestones(!milestones)}><TreeIcon name="star" size={15}/>Milestones</button>
          </div>
          <div className="mt-result-count">
            <span role="status">{match.length.toLocaleString('en-US')} {match.length===1?'memory':'memories'}</span>
            {searching&&<button className="mt-link" onClick={()=>{resetSearch();search.current?.focus();}}>Clear filters</button>}
          </div>
          <MemoryIndex key={[view,query,chapter,favorites,milestones].join('|')} items={match} chapters={tree.chapters}
            selected={activeId} view={view} choose={readResult} selectPage={m=>choose(m)} jump={m=>choose(m,true)}/></>:<p>Saved memories will appear here.</p>}
        </>}
      </section>
      {view==='tree'&&selection&&<article className="mt-keepsake" ref={detail} aria-labelledby="mt-selected-title">
        <div className="mt-keepsake-meta">
          <time dateTime={selection.date+(selection.time?'T'+selection.time:'')}>{displayDay(selection.date)}</time>
          {selection.favorite&&<span aria-label="Favorite"><TreeIcon name="heart" size={16}/></span>}{selection.milestone&&<span>✦ Milestone</span>}
          <button type="button" title="Read full memory" aria-label="Read full memory" onClick={e=>read(selection,{opener:e.currentTarget})}><TreeIcon name="expand"/></button>
        </div>
        <h2 id="mt-selected-title" aria-live="polite">{selection.title}</h2>
        <p className="mt-chapter-name">{[tree.chapters.find(c=>c.id===selection.chapterId)?.name,selection.time,selection.location].filter(Boolean).join(' · ')}</p>
        {photographs}
        {selection.story&&<p className="mt-story">{selection.story}</p>}
        {!!selection.tags.length&&<p className="mt-tags">{selection.tags.join(' · ')}</p>}
        <Sprig/>
        <div className="mt-detail-actions">
          <button disabled={position<=0} onClick={()=>choose(neighbors[position-1])}>← Earlier</button>
          <button className="mt-link" onClick={()=>findLeaf(selection)}>Find this leaf ↗</button>
          <button disabled={position===neighbors.length-1} onClick={()=>choose(neighbors[position+1])}>Later →</button>
        </div>
        {editable&&planted&&detailedSelection&&<div className="mt-detail-actions mt-manage">
          <button disabled={busy||waitingForPhotos} onClick={()=>open(detailedSelection)}>Edit</button>
          {manage(detailedSelection,waitingForPhotos)}
        </div>}
      </article>}
    </div>
    {(demo||planted)&&<RelationshipNotes tree={tree} today={today} ordered={ordered}/>}
    {reader&&<MemoryScroll {...reader} tree={tree} currentPage={currentPage} photoSource={photoSource}
      paused={screenTree.settings.paused} close={()=>setReader(null)} findLeaf={findLeaf}
      busy={busy} error={displayError} controls={editable&&planted?{
        favorite:memory=>void commit({...tree,memories:tree.memories.map(m=>m.id===memory.id?{...m,favorite:!m.favorite}:m)}),
        actions:(memory,waiting)=><>
          <button disabled={busy||waiting} onClick={()=>{setReader(null);open(memory);}}>Edit memory</button>
          {manage(memory,waiting)}
        </>,
      }:undefined}/>}
    {mode==='memory'&&editing&&<MemoryComposer initial={editing.input} editing={!!editing.id} cloud={cloud}
      chapters={tree.chapters} busy={busy} paused={screenTree.settings.paused} error={displayError}
      save={saveMemory} close={()=>setMode(null)}/>}
    {mode&&mode!=='memory'&&<GardenDialog title={mode==='plant'?'Plant your Memory Tree':mode==='appearance'?'Tree appearance':mode==='chapters'?'Relationship chapters':
      'Delete this memory?'} close={()=>setMode(null)} busy={busy}>
      {displayError}
      {mode==='plant'&&full&&<p>This tree is full. Your memories will stay here when you plant another tree.</p>}
      {mode==='plant'&&<SettingsForm initial={full?seedling.settings:tree.settings} plant busy={busy} save={settings=>void onPlant(settings)}/>}
      {mode==='appearance'&&<SettingsForm initial={{...tree.settings,view}} plant={false} busy={busy} save={async settings=>{
        if(await commit({...tree,settings}))setMode(null);
      }}/>}
      {mode==='chapters'&&<ChaptersForm initial={tree.chapters} next={tree.nextBranch} busy={busy} save={(c,n)=>void saveChapters(c,n)}/>}
      {mode==='delete'&&<><p>“{deleting?.title}” and its photographs will be removed from this tree.</p>
        <button disabled={busy} className="mt-primary" onClick={()=>void remove()}>Delete memory</button></>}
    </GardenDialog>}
  </>;
}
