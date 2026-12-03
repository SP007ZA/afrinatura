import Image from 'next/image';
import Link from 'next/link';
import { getSiteUiSections } from '@/lib/site-ui-content';
import { getContactSettings, googleMapsSearchUrl } from '@/lib/queries/contact-settings';

export async function SiteFooter() {
  const [sections, contact] = await Promise.all([
    getSiteUiSections(),
    getContactSettings(),
  ]);
  const address = contact.physicalAddress.trim();
  const phoneHref = contact.contactPhone.replace(/[^\d+]/g, '');
  return (
    <footer className="border-t border-brand/10 bg-brand-dark text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
        <div>
          <div className="inline-block rounded-xl bg-white p-2">
            <Image src="/africanatura-logo.jpg" alt="Afrinatura" width={150} height={150} className="h-16 w-auto" />
          </div>
          <p className="mt-4 max-w-xs text-sm leading-6 text-brand-soft">
            Natural African wellness, thoughtfully formulated and delivered nationwide.
          </p>
        </div>
        {sections.map((section) => (
          <div key={section.key}>
            <h2 className="font-serif text-lg text-gold-light">{section.title}</h2>
            <nav className="mt-3 grid gap-2 text-sm text-brand-soft" aria-label={section.title}>
              {section.items.filter((item) => item.visible).sort((a, b) => a.sortOrder - b.sortOrder).map((item) => (
                item.href.startsWith('/')
                  ? <Link key={item.id} href={item.href} className="transition hover:text-white">{item.label}</Link>
                  : <a key={item.id} href={item.href} target="_blank" rel="noreferrer" className="transition hover:text-white">{item.label}</a>
              ))}
            </nav>
          </div>
        ))}
        <div>
          <h2 className="font-serif text-lg text-gold-light">Contact us</h2>
          <div className="mt-3 grid gap-2 text-sm text-brand-soft">
            <a href={`mailto:${contact.contactEmail}`} className="break-all transition hover:text-white">{contact.contactEmail}</a>
            <a href={`tel:${phoneHref}`} className="transition hover:text-white">{contact.contactPhone}</a>
            {address && (
              <div>
                <p className="whitespace-pre-line">{address}</p>
                <a href={googleMapsSearchUrl(address)} target="_blank" rel="noreferrer"
                  className="mt-2 inline-block font-medium text-gold-light underline underline-offset-4 hover:text-white">
                  View map
                </a>
              </div>
            )}
            {contact.socialLinks.length > 0 && (
              <div className="mt-2">
                <h3 className="mb-2 font-semibold text-white">Follow us</h3>
                <nav className="grid gap-2" aria-label="Social media">
                  {contact.socialLinks.map((link) => (
                    <a key={`${link.label}-${link.url}`} href={link.url} target="_blank" rel="noreferrer"
                      className="transition hover:text-white">
                      {link.label}
                    </a>
                  ))}
                </nav>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-brand-soft">
        © {new Date().getFullYear()} Afrinatura (Pty) Ltd. All rights reserved.
      </div>
    </footer>
  );
}
