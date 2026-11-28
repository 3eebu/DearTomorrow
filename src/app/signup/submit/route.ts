import {NextResponse} from 'next/server';
import {appOrigin,matchesHostedOrigin,supabaseConfig} from '@/lib/accounts/config';
import {email,field,validPassword} from '@/lib/accounts/form-fields';
import {displayName} from '@/lib/accounts/identity';
import {BodyTooLarge,boundedBytes} from '@/lib/accounts/request-body';
import {accountClient,accountLanding} from '@/lib/accounts/server';
import {recordAuthError} from '@/lib/accounts/service-events';

const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'};
const maxFormBytes=8*1024;

export async function POST(request:Request) {
  const origin=appOrigin();
  if(!matchesHostedOrigin(request.headers.get('host'))||request.headers.get('origin')!==origin) {
    return new Response(null,{status:403,headers});
  }
  const redirect=(destination:string)=>NextResponse.redirect(new URL(destination,origin),{status:303,headers});
  if(!supabaseConfig())return redirect('/signup?message=unavailable');
  if(request.headers.get('content-type')?.split(';',1)[0].trim().toLowerCase()!=='application/x-www-form-urlencoded') {
    return new Response(null,{status:415,headers});
  }

  let form:URLSearchParams;
  try {
    form=new URLSearchParams((await boundedBytes(request,maxFormBytes)).toString('utf8'));
  } catch(error) {
    if(error instanceof BodyTooLarge)return new Response(null,{status:413,headers});
    return redirect('/signup?message=details');
  }

  const name=displayName(field(form,'name')),address=email(form),password=field(form,'password');
  if(!name||!address||!validPassword(password))return redirect('/signup?message=details');

  try {
    const client=await accountClient();
    if(!client)return redirect('/signup?message=unavailable');
    const {data,error}=await client.auth.signUp({email:address,password,options:{
      data:{display_name:name},emailRedirectTo:origin+'/auth/confirm',
    }});
    if(error)recordAuthError(error.status);
    if(error?.status===429)return redirect('/signup?message=signup-rate');
    if(error&&error.status!==422)return redirect('/signup?message=try');
    if(data?.session&&data.user?.email_confirmed_at) {
      return redirect(await accountLanding(client,data.user.id)??'/welcome');
    }
    return redirect('/login?message=verification');
  } catch {
    recordAuthError();
    return redirect('/signup?message=try');
  }
}
