import {NextRequest,NextResponse} from 'next/server';
import {account,privateStorage} from '@/lib/accounts/server';
import {appOrigin,matchesHostedOrigin} from '@/lib/accounts/config';
import {describeDocument,sourceIdPattern,uuidPattern,type CloudDocument,type LibraryItem,type ScopeResult} from '@/lib/accounts/documents';
import {isSpaceKind} from '@/lib/accounts/identity';
import {packMedia,PrivateMediaUnavailable,restoreMedia} from '@/lib/accounts/media';
import {recordServiceEvent} from '@/lib/accounts/service-events';
import {cloudChunkBytes,cloudMaxParts,cloudRequestBytes,directCloudRequestBytes} from '@/lib/accounts/cloud-transport';
import {BodyTooLarge,boundedBytes} from '@/lib/accounts/request-body';
import type {BookShelfEntry} from '@/lib/book-shelf';
import {valleyDesign} from '@/lib/memory-books';
import type {Tree} from '@/lib/memory-tree';

const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const failure=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const conflict=()=>{
  recordServiceEvent('workspace.revision_conflict');
  return failure(409,'Another tab saved a newer version. Export this draft and reopen your library before retrying.');
};
const databaseUnavailable=(status:number)=>status===0||status>=500;
function streamedJson(value:unknown) {
  const body=new Blob([JSON.stringify(value)]);
  let offset=0;
  const stream=new ReadableStream<Uint8Array>({
    async pull(controller) {
      const part=await body.slice(offset,offset+64*1024).arrayBuffer();
      controller.enqueue(new Uint8Array(part));
      offset+=part.byteLength;
      if(offset===body.size)controller.close();
    },
  });
  return new Response(stream,{headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
}

function shelfBookmaking(value:unknown):BookShelfEntry['bookmaking'] {
  if(!value||typeof value!=='object'||!('version' in value)||value.version!==1)return undefined;
  return {
    version:1,
    collection:'collection' in value&&typeof value.collection==='string'?value.collection:undefined,
    series:'series' in value&&typeof value.series==='string'?value.series:undefined,
    volume:'volume' in value&&typeof value.volume==='number'?value.volume:undefined,
  };
}

async function stageChunk(request:NextRequest,actor:string,transfer:string) {
  const ordinal=request.headers.get('x-dear-part');
  if(!uuidPattern.test(transfer)||!ordinal||!/^\d{1,2}$/.test(ordinal)||Number(ordinal)>=cloudMaxParts||
    request.headers.get('content-type')!=='application/octet-stream')return failure(400,'Invalid upload fragment.');
  const store=privateStorage();
  if(!store) {
    recordServiceEvent('upload.stage_failed');
    return failure(503,'Private upload storage is not configured.');
  }
  const bytes=await boundedBytes(request,cloudChunkBytes);
  if(!bytes.length)return failure(400,'Invalid upload fragment.');
  const {error,status}=await store.rpc('dt_stage_cloud_chunk',{actor,transfer,ordinal:Number(ordinal),encoded:bytes.toString('base64')});
  if(error?.code==='54000')return failure(409,'Another upload is still in progress. Keep this draft open and retry.');
  if(error) {
    recordServiceEvent(databaseUnavailable(status)?'database.unavailable':'upload.stage_failed');
    return failure(503,'The upload fragment could not be saved. Keep this draft open and retry.');
  }
  return NextResponse.json({staged:true},{headers});
}

async function readTransfer(actor:string,transfer:string,parts:number,store:NonNullable<ReturnType<typeof privateStorage>>) {
  const chunks:Buffer[]=[];
  let total=0;
  for(let first=0;first<parts;first+=4) {
    const batch=await Promise.all(Array.from({length:Math.min(4,parts-first)},(_,i)=>
      store.rpc('dt_read_cloud_chunk',{actor,transfer,ordinal:first+i,parts})));
    for(const {data,error,status} of batch) {
      if(error) {
        recordServiceEvent(databaseUnavailable(status)?'database.unavailable':'upload.stage_failed');
        throw new UploadUnavailable();
      }
      if(typeof data!=='string')return null;
      const chunk=Buffer.from(data,'base64');
      if(!chunk.length||chunk.length>cloudChunkBytes||(chunks.length<parts-1&&chunk.length!==cloudChunkBytes))return null;
      total+=chunk.length;
      if(total>cloudRequestBytes)throw new BodyTooLarge();
      chunks.push(chunk);
    }
  }
  return Buffer.concat(chunks,total);
}
class UploadUnavailable extends Error {}

export async function POST(request:NextRequest) {
  if(!matchesHostedOrigin(request.headers.get('host'))||request.headers.get('origin')!==appOrigin())return failure(403,'This request must come from Dear Tomorrow.');
  const session=await account();
  if(!session)return failure(401,'Sign in and verify your email to open your private library.');
  const {client,user}=session;
  if(request.headers.get('x-dear-account')!==user.id)return failure(409,'This tab belongs to a different account. Reopen My Space.');
  try {
    const transfer=request.headers.get('x-dear-transfer');
    if(transfer!==null)return await stageChunk(request,user.id,transfer);
    const requestLimit=process.env.VERCEL==='1'?directCloudRequestBytes:cloudRequestBytes;
    let input=JSON.parse((await boundedBytes(request,requestLimit)).toString('utf8')) as Record<string,unknown>;
    if(input?.action==='complete-upload'||input?.action==='cancel-upload') {
      const {upload,parts}=input;
      if(typeof upload!=='string'||!uuidPattern.test(upload))return failure(400,'Invalid upload.');
      const store=privateStorage();
      if(!store) {
        recordServiceEvent('upload.stage_failed');
        return failure(503,'Private upload storage is not configured.');
      }
      if(input.action==='cancel-upload') {
        const {error,status}=await store.rpc('dt_drop_cloud_transfer',{actor:user.id,transfer:upload});
        if(error)recordServiceEvent(databaseUnavailable(status)?'database.unavailable':'upload.stage_failed');
        return error?failure(503,'The upload could not be canceled.'):NextResponse.json({canceled:true},{headers});
      }
      if(typeof parts!=='number'||!Number.isInteger(parts)||parts<2||parts>cloudMaxParts)return failure(400,'Invalid upload.');
      const saved=await readTransfer(user.id,upload,parts,store);
      if(!saved) {
        recordServiceEvent('upload.incomplete');
        return failure(409,'This upload expired or is incomplete. Keep this draft open and retry.');
      }
      const {error,status}=await store.rpc('dt_drop_cloud_transfer',{actor:user.id,transfer:upload});
      if(error) {
        recordServiceEvent(databaseUnavailable(status)?'database.unavailable':'upload.stage_failed');
        return failure(503,'The upload could not be completed. Keep this draft open and retry.');
      }
      input=JSON.parse(saved.toString('utf8')) as Record<string,unknown>;
      if(input?.action!=='save')return failure(400,'Only a save can use a staged upload.');
    }
    if(!input||typeof input!=='object'||Array.isArray(input))return failure(400,'This change could not be read.');
    const {action,kind}=input;
    // Recheck a visible recipient tab without fetching pages or attachments.
    if(action==='journey-access') {
      if(typeof input.document!=='string'||!uuidPattern.test(input.document))return failure(404,'This journey is unavailable.');
      const {data,error}=await client.rpc('dt_library',{include_shared:true});
      if(error||!Array.isArray(data))return failure(503,'Could not check shared access.');
      const shared=(data as LibraryItem[]).some(item=>item.id===input.document&&item.kind==='journeys'&&!item.owned);
      return NextResponse.json({shared},{headers});
    }
    if(action==='read') {
      if(typeof input.document!=='string'||!uuidPattern.test(input.document))return failure(404,'This memory is unavailable.');
      const {data,error,status}=await client.rpc('dt_read_document',{document:input.document});
      if(error&&databaseUnavailable(status)) {
        recordServiceEvent('database.unavailable');
        return failure(503,'This memory could not be loaded. Try again shortly.');
      }
      if(error||!data)return failure(404,'This memory is unavailable.');
      const doc=data as CloudDocument;
      const payload=await restoreMedia(doc.payload,doc.ownerId+'/'+doc.kind+'/'+doc.sourceId,privateStorage());
      const {ownerId,...view}=doc;
      return streamedJson({...view,payload});
    }
    if(!isSpaceKind(kind))return failure(400,'Choose a valid workspace.');
    if(action==='scope') {
      const id=input.id;
      if(id!==undefined&&(typeof id!=='string'||!sourceIdPattern.test(id)))return failure(400,'Choose a valid memory.');
      const view=input.view;
      const memoryId=input.memory;
      if(view==='tree-photos'&&(typeof memoryId!=='string'||!sourceIdPattern.test(memoryId)))return failure(400,'Choose a valid memory.');
      if((view==='tree-index'||view==='tree-photos')&&(kind!=='trees'||!id||input.content!==true))return failure(400,'Choose a valid tree.');
      if(input.content===true&&id===undefined)return failure(400,'Choose one memory to open.');
      const {data,error,status}=await client.rpc('dt_scope',{kind_name:kind,include_content:input.content===true,entry_id:id??null});
      if(error&&databaseUnavailable(status)) {
        recordServiceEvent('database.unavailable');
        return failure(503,'This library could not be loaded. Try again shortly.');
      }
      if(error||!data)return failure(403,'This private library could not be opened.');
      const scope=data as ScopeResult;
      if(view==='book-shelf') {
        if(kind!=='books'||id!==undefined||input.content===true)return failure(400,'Choose a valid book shelf.');
        // Select only shelf fields through the owner's RLS policy. The second scope
        // read guards against a save between the revision and projection queries.
        const bindingFields=['fabric','lettering','ink','initials','branding','date','spineTitle','bands','ribbon',
          'illustration','border','corners','clasp','spineColor','spineLettering','ornament'] as const;
        const {data:rows,error:rowError}=await client.from('dt_documents').select(
          `source_id,title,updated_at,summary,subtitle:payload->>subtitle,createdAt:payload->>createdAt,archived:payload->archived,
          widthMm:payload->widthMm,heightMm:payload->heightMm,color:payload->cover->>color,material:payload->cover->>material,
          motif:payload->cover->design->>motif,frontId:payload->cover->design->surfaces->front->>id,
          chapters:payload->chapters,bookmaking:payload->bookmaking,
          fabric:payload->cover->design->fabric,lettering:payload->cover->design->lettering,ink:payload->cover->design->ink,
          initials:payload->cover->design->initials,branding:payload->cover->design->branding,date:payload->cover->design->date,
          spineTitle:payload->cover->design->spineTitle,bands:payload->cover->design->bands,ribbon:payload->cover->design->ribbon,
          illustration:payload->cover->design->illustration,border:payload->cover->design->border,corners:payload->cover->design->corners,
          clasp:payload->cover->design->clasp,spineColor:payload->cover->design->spineColor,spineLettering:payload->cover->design->spineLettering,
          ornament:payload->cover->design->ornament`
        ).eq('owner_id',user.id).eq('kind','books');
        const {data:latest,error:latestError}=await client.rpc('dt_scope',{kind_name:kind,include_content:false});
        if(rowError||latestError||!rows||!latest)return failure(503,'Your book shelf could not be opened.');
        if(latest.revision!==scope.revision||rows.length!==scope.documents.length) {
          return failure(409,'Your book shelf changed while it was opening. Reload to see the latest version.');
        }
        const books:BookShelfEntry[]=rows.map(row=>{
          // Rebuild the guided thumbnail without fetching page objects or photos.
          const material=row.material==='leather'||row.material==='smooth'?row.material:'linen';
          const design=row.motif==='valley' && row.frontId==null ? valleyDesign(row.title,material) : undefined;
          if(design) {
            // Keep the shelf light. A mounted photo is resolved with the private
            // document at the desk, never pulled into the library projection.
            for(const key of bindingFields) {
              if(row[key]!=null)Object.assign(design,{[key]:row[key]});
            }
            if(row.ribbon==null)delete design.ribbon;
            if(design.illustration==='photo')design.illustration='none';
          }
          return {
            id:row.source_id,title:row.title,subtitle:row.subtitle??'',createdAt:row.createdAt??row.updated_at,
            updatedAt:row.updated_at,archived:row.archived===true,widthMm:Number(row.widthMm)||203.2,heightMm:Number(row.heightMm)||203.2,
            cover:{color:row.color??'#643e4a',material,design},
            pageCount:Number(row.summary?.pages)||0,chapterCount:Array.isArray(row.chapters)?row.chapters.length:0,
            bookmaking:shelfBookmaking(row.bookmaking),
          };
        });
        return streamedJson({revision:scope.revision,books});
      }
      if(input.content===true) {
        if(view==='tree-index'||view==='tree-photos') {
          const entry=scope.documents[0];
          if(!entry)return failure(404,'This tree is unavailable.');
          const tree=entry.payload as Tree;
          if(view==='tree-index') {
            entry.photoMemoryIds=tree.memories.filter(memory=>memory.photos.length).map(memory=>memory.id);
            entry.payload={...tree,memories:tree.memories.map(memory=>({...memory,photos:[]}))};
          } else {
            const memory=tree.memories.find(memory=>memory.id===memoryId);
            if(!memory)return failure(404,'This memory is unavailable.');
            entry.payload=await restoreMedia(memory.photos,user.id+'/trees/'+entry.id,privateStorage());
          }
          return streamedJson(scope);
        }
        const store=privateStorage();
        for(const item of scope.documents)item.payload=await restoreMedia(item.payload,user.id+'/'+kind+'/'+item.id,store);
      }
      return streamedJson(scope);
    }
    if(action!=='save'||!Number.isSafeInteger(input.expected)||!Array.isArray(input.changes)||input.changes.length>100||
      !Array.isArray(input.removals)||!input.removals.every(id=>typeof id==='string'&&sourceIdPattern.test(id))) {
      return failure(400,'This change could not be read.');
    }
    const {data:scopeData,error:authError,status:scopeStatus}=await client.rpc('dt_scope',{kind_name:kind,include_content:false});
    if(authError&&databaseUnavailable(scopeStatus)) {
      recordServiceEvent('database.unavailable');
      return failure(503,'The cloud library is temporarily unavailable. Keep your draft open.');
    }
    if(authError)return failure(403,'This account cannot save changes.');
    const importing=input.importing===true;
    const raw=input.changes.map(change=>describeDocument(kind,change));
    if(new Set(raw.map(item=>item.id)).size!==raw.length||raw.some(item=>!sourceIdPattern.test(item.id)))return failure(400,'Document IDs must be distinct.');
    const receipt=importing&&typeof input.receipt==='string'&&/^[a-f0-9]{64}$/.test(input.receipt)?input.receipt:null;
    if(importing&&!receipt)return failure(400,'This import needs its source fingerprint.');
    if(receipt) {
      const {data,error,status}=await client.from('dt_imports').select('source_id').eq('owner_id',user.id).eq('kind',kind)
        .eq('fingerprint',receipt).maybeSingle();
      if(error) {
        recordServiceEvent(databaseUnavailable(status)?'database.unavailable':'workspace.save_failed');
        return failure(503,'Import status could not be confirmed.');
      }
      if(data)return NextResponse.json({imported:false,sourceId:data.source_id},{headers});
    }
    // Avoid uploading files for an already stale revision. The transaction still
    // decides races between this check and the commit.
    const revision=(scopeData as ScopeResult|null)?.revision;
    if(!Number.isSafeInteger(revision)) {
      recordServiceEvent('workspace.save_failed');
      return failure(503,'The current cloud revision could not be confirmed. Keep your draft open.');
    }
    if(revision!==input.expected)return conflict();
    const store=privateStorage();
    const changes=[];
    for(const doc of raw) {
      const payload=await packMedia(doc.payload,user.id+'/'+kind+'/'+doc.id,store);
      changes.push({...doc,payload});
    }
    const {data,error,status}=await client.rpc('dt_commit_scope',{
      kind_name:kind,expected:input.expected,changes,removals:input.removals,meta:input.metadata??{},receipt,
    });
    if(error?.code==='40001')return conflict();
    if(error||!data) {
      recordServiceEvent(error&&databaseUnavailable(status)?'database.unavailable':'workspace.save_failed');
      return failure(503,'The cloud could not confirm this save. Reopen your library to check the saved version.');
    }
    return NextResponse.json(data,{headers});
  } catch(error) {
    if(error instanceof BodyTooLarge)return failure(413,'This upload exceeds the allowed request size.');
    if(error instanceof PrivateMediaUnavailable||error instanceof UploadUnavailable) {
      return failure(503,'Private storage is temporarily unavailable. Keep your draft open and retry.');
    }
    return failure(400,'The private workspace could not complete this request. Keep your draft open or export a backup.');
  }
}
