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
    <footer className="border-t border-brand/10 bg-white text-ink">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
        <div>
          <Image src="/images/afrinatura-logo.png" alt="Afrinatura" width={600} height={198} className="h-16 w-auto" />
          <p className="mt-4 max-w-xs text-sm leading-6 text-stone-600">
            Natural African wellness, thoughtfully formulated and delivered nationwide.
          </p>
          <Link href="/bulk-orders" className="mt-3 inline-block text-sm font-semibold text-brand underline underline-offset-4 transition hover:text-brand-dark">
            Bulk Orders & White Labelling
          </Link>
        </div>
        {sections.map((section) => (
          <div key={section.key}>
            <h2 className="font-serif text-lg text-brand">{section.title}</h2>
            <nav className="mt-3 grid gap-2 text-sm text-stone-600" aria-label={section.title}>
              {section.items.filter((item) => item.visible).sort((a, b) => a.sortOrder - b.sortOrder).map((item) => {
                const href = item.href === '/shop' ? '/#shop' : item.href;
                return href.startsWith('/')
                  ? <Link key={item.id} href={href} className="transition hover:text-brand">{item.label}</Link>
                  : <a key={item.id} href={href} target="_blank" rel="noreferrer" className="transition hover:text-brand">{item.label}</a>;
              })}
            </nav>
          </div>
        ))}
        <div>
          <h2 className="font-serif text-lg text-brand">Contact us</h2>
          <div className="mt-3 grid gap-2 text-sm text-stone-600">
            <a href={`mailto:${contact.contactEmail}`} className="break-all transition hover:text-brand">{contact.contactEmail}</a>
            <a href={`tel:${phoneHref}`} className="transition hover:text-brand">{contact.contactPhone}</a>
            {address && (
              <div>
                <p className="whitespace-pre-line">{address}</p>
                <a href={googleMapsSearchUrl(address)} target="_blank" rel="noreferrer"
                  className="mt-2 inline-block font-medium text-brand underline underline-offset-4 hover:text-brand-dark">
                  View map
                </a>
              </div>
            )}
            {contact.socialLinks.length > 0 && (
              <div className="mt-2">
                <h3 className="mb-2 font-semibold text-brand">Follow us</h3>
                <nav className="grid gap-2" aria-label="Social media">
                  {contact.socialLinks.map((link) => (
                    <a key={`${link.label}-${link.url}`} href={link.url} target="_blank" rel="noreferrer"
                      className="transition hover:text-brand">
                      {link.label}
                    </a>
                  ))}
                </nav>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="border-t border-brand/10 px-5 py-5 text-center text-xs text-stone-500">
        © {new Date().getFullYear()} Afrinatura (Pty) Ltd. All rights reserved.
      </div>
    </footer>
  );
}
