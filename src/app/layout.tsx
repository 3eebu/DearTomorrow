import type { Metadata } from 'next';
import './fonts/brand.css';
import './globals.css';
import './site-navigation.css';
import './accounts.css';
import './stationery.css';
import {SiteNavigation} from '@/components/site-navigation';
import {AccountNav} from '@/components/accounts/account-nav';
import {supabaseConfig} from '@/lib/accounts/config';
export const metadata:Metadata={title:'Dear Tomorrow — Some words are worth waiting for',description:'An intimate private world for Letters, Adventure Book, Memory Tree and Journeys. Phase 1 preview.',robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><SiteNavigation account={<AccountNav enabled={!!supabaseConfig()}/>}>{children}</SiteNavigation></body></html>}
