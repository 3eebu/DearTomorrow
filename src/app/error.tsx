'use client';
import Link from 'next/link';
import {unstable_isUnrecognizedActionError} from 'next/navigation';
import './story-pages.css';

export default function ErrorPage({error,reset}:{error:Error & {digest?:string};reset:()=>void}) {
  const outdated=unstable_isUnrecognizedActionError(error);
  return <main className="dt-system-page" aria-labelledby="dt-error-title">
    <span className="dt-system-mark" aria-hidden="true">✧</span>
    <p className="dt-overline">A MOMENT TO RESET</p>
    <h1 id="dt-error-title">This page needs another moment.</h1>
    <p>{outdated?'Reload this page to get the latest version, then try again.':'Please try again. Your private account details stay private.'}</p>
    <div className="dt-system-actions"><button type="button" onClick={outdated?()=>window.location.reload():reset}>Try again</button><Link href="/">Return home</Link></div>
  </main>;
}
