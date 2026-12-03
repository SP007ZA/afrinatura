import { getEditableSitePage } from '@/lib/site-ui-content';
import { ContactForm } from '@/components/contact-form';
import { getContactSettings, googleMapsSearchUrl } from '@/lib/queries/contact-settings';

export default async function ContactPage() {
  const [page, contact] = await Promise.all([
    getEditableSitePage('contact'),
    getContactSettings(),
  ]);
  const address = contact.physicalAddress.trim();
  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">Get in touch</p>
      <h1 className="mt-2 font-serif text-4xl text-brand">{page?.title ?? 'How can we help?'}</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_320px]">
        <ContactForm />
        <aside className="rounded-2xl bg-brand-dark p-6 text-white">
          <h2 className="font-serif text-xl text-gold-light">Contact</h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-6 text-brand-soft">{page?.content ?? 'Afrinatura (Pty) Ltd\ninfo@afrinatura.co.za\n+27 83 498 5907'}</p>
          {address && (
            <div className="mt-5 border-t border-white/15 pt-4">
              <h3 className="font-semibold text-white">Physical address</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-brand-soft">{address}</p>
              <a href={googleMapsSearchUrl(address)} target="_blank" rel="noreferrer"
                className="mt-3 inline-block text-sm font-semibold text-gold-light underline underline-offset-4 hover:text-white">
                View on Google Maps
              </a>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
