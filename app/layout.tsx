import './globals.css';
import type { Metadata } from 'next';
import Script from 'next/script';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { WhatsAppButton } from '@/components/whatsapp-button';
import { SiteChrome } from '@/components/site-chrome';
import { AuthSessionSync } from '@/components/auth-session-sync';
import { Nunito, Open_Sans } from 'next/font/google';
import { auth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const openSans = Open_Sans({ subsets: ['latin'], variable: '--font-open-sans' });
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito' });

export const metadata: Metadata = {
  title: 'Afrinatura — Natural Herbal Wellness',
  description: "Africa's natural wellness, delivered. Herbal supplements for women's wellness, men's health and general wellbeing.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {

  const session = await auth();
  return (
    <html lang="en">
      <body className={`${openSans.variable} ${nunito.variable} min-h-screen flex flex-col bg-background font-sans text-ink antialiased`}>
        <AuthSessionSync />
        <SiteChrome
          header={<SiteHeader session={session} />} 
          footer={<SiteFooter />}
          floatingAction={<WhatsAppButton />}
        >
          {children}
        </SiteChrome>
        {process.env.NEXT_PUBLIC_GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">{`
              window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
              gtag('js',new Date());gtag('config','${process.env.NEXT_PUBLIC_GA_ID}');
            `}</Script>
          </>
        )}
      </body>
    </html>
  );
}