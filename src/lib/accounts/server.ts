import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { appOrigin, supabaseConfig } from './config';
import { spaces, type SpaceKind } from './identity';
import { withoutProviderTokens } from './oauth';
import { recordServiceEvent } from './service-events';
import { recoveryCookie, verifiesRecovery } from './recovery';

export async function accountClient({oauthExchange=false}:{oauthExchange?:boolean}={}) {
  const config = supabaseConfig();
  if (!config) return null;
  const store = await cookies();
  return createServerClient(config.url,config.key,{
    global:oauthExchange?{fetch:withoutProviderTokens(config.url)}:undefined,
    cookieOptions:{httpOnly:true,sameSite:'lax',secure:appOrigin().startsWith('https:')},
    cookies:{
      getAll:()=>store.getAll(),
      setAll:(updates)=>{
        try { for(const {name,value,options} of updates)store.set(name,value,options); }
        catch { /* Middleware refreshes sessions on read-only Server Components. */ }
      },
    },
  });
}

export async function accountLanding(client:NonNullable<Awaited<ReturnType<typeof accountClient>>>, userId:string) {
  const {data,error} = await client.from('dt_profiles').select('onboarded,deleting_at').eq('id',userId).single();
  if (error || !data) return null;
  if (data.deleting_at) return '/settings';
  return data.onboarded ? '/my-space' : '/welcome';
}

export function privateStorage() {
  const config = supabaseConfig();
  const secret = process.env.SUPABASE_SECRET_KEY;
  return config && secret ? createClient(config.url,secret,{auth:{autoRefreshToken:false,persistSession:false}}) : null;
}

export type Profile = {display_name:string; dear_id:string; onboarded:boolean; deleting_at:string|null; avatar:string|null};
export async function account() {
  const client = await accountClient();
  if(!client)return null;
  const {data:{user},error} = await client.auth.getUser();
  if(error&&(error.status===0||(error.status??0)>=500||error.name==='AuthRetryableFetchError')) {
    recordServiceEvent('auth.unavailable');
  }
  if(!user?.email_confirmed_at)return null;
  return {client,user};
}

export async function recoveryAccount() {
  const session=await account();
  const proof=(await cookies()).get(recoveryCookie)?.value;
  if(!session||!proof)return null;
  const {data}=await session.client.auth.getSession();
  return data.session?.user.id===session.user.id&&verifiesRecovery(proof,data.session.access_token)?session:null;
}

export async function requireAccount() {
  const session = await account();
  if(!session)redirect('/login');
  const {data,error} = await session.client.from('dt_profiles')
    .select('display_name,dear_id,onboarded,deleting_at,avatar').eq('id',session.user.id).single();
  if(error || !data) {
    recordServiceEvent('database.unavailable');
    throw new Error('Your private profile could not be loaded.');
  }
  return {...session,profile:data as Profile};
}

export async function workspaceScope(kind:SpaceKind,mode?:string) {
  if(mode!=='mine')return undefined;
  const {user,profile} = await requireAccount();
  if(profile.deleting_at)redirect('/settings');
  return {owner:user.id,kind,path:spaces[kind].path,...(kind==='books'?{displayName:profile.display_name}:{})};
}
