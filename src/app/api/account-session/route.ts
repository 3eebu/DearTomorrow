import {NextResponse} from 'next/server';
import {account,privateStorage} from '@/lib/accounts/server';
import {mediaBucket} from '@/lib/accounts/media';
export const dynamic='force-dynamic';

export async function GET(request:Request) {
  const session=await account();
  const headers={'Cache-Control':'private, no-store'};
  const version=new URL(request.url).searchParams.get('photo');
  const missing=()=>new NextResponse(null,{status:404,headers});
  if(version!==null&&!session)return missing();
  if(!session)return NextResponse.json({id:null},{headers});
  const {data}=await session.client.from('dt_profiles').select('display_name,deleting_at,avatar').eq('id',session.user.id).maybeSingle();
  if(!data)return NextResponse.json({error:'Profile unavailable.'},{status:503,headers});
  // Keep session checks small. Only the signed-in owner's current photo can be read.
  const prefix=session.user.id+'/avatar/';
  const digest=!data.deleting_at&&data.avatar?.startsWith(prefix)?data.avatar.slice(prefix.length):'';
  const photo=/^[a-f0-9]{64}$/.test(digest)?digest:null;
  if(version!==null) {
    if(version!==photo)return missing();
    const image=await privateStorage()?.storage.from(mediaBucket).download(data.avatar);
    if(!image?.data||!/^image\/(jpeg|png|webp)$/.test(image.data.type))return missing();
    return new NextResponse(image.data,{headers:{...headers,'Content-Type':image.data.type,
      'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}});
  }
  const connection=data.deleting_at?null:(await session.client.rpc('dt_connection_view')).data;
  return NextResponse.json({id:session.user.id,name:data.display_name,photo,paired:!!connection?.partner,deleting:!!data.deleting_at},{headers});
}
