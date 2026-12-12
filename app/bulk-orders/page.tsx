import type { Metadata } from 'next';
import Link from 'next/link';
import { getContactSettings } from '@/lib/queries/contact-settings';

export const metadata: Metadata = {
  title: 'Bulk Orders & White Labelling | AfriNatura',
  description: 'Contact AfriNatura about bulk orders, wholesale supply, private labelling and product development.',
};

export default async function BulkOrdersPage() {
  const contact = await getContactSettings();
  const phoneHref = contact.contactPhone.replace(/[^\d+]/g, '');

  return (
    <main className="bg-white">
      <section className="mx-auto max-w-5xl px-5 py-14 sm:px-6 md:py-20">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">Business solutions</p>
        <h1 className="mt-3 font-serif text-4xl text-brand sm:text-5xl">Bulk Orders &amp; White Labelling</h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-stone-600">
          AfriNatura supports retailers, distributors and entrepreneurs with bulk orders, wholesale supply, private-label services and product development.
        </p>

        <div className="mt-10 grid gap-8 md:grid-cols-[1fr_320px]">
          <div>
            <h2 className="font-serif text-2xl text-brand">Let&apos;s discuss your requirements</h2>
            <p className="mt-3 leading-7 text-stone-600">
              For pricing, product availability, minimum order quantities and white-label options, please contact our office for more information. Our team will help you explore the right solution for your business.
            </p>
            <Link href="/contact" className="mt-6 inline-flex rounded-full bg-brand px-6 py-3 font-semibold text-white transition hover:bg-brand-dark">
              Send an enquiry
            </Link>
          </div>

          <aside className="rounded-2xl border border-brand/10 bg-white p-6">
            <h2 className="font-serif text-xl text-brand">Contact the office</h2>
            <div className="mt-4 grid gap-3 text-sm">
              <a className="break-all font-medium text-brand underline underline-offset-4" href={`mailto:${contact.contactEmail}`}>{contact.contactEmail}</a>
              <a className="font-medium text-brand underline underline-offset-4" href={`tel:${phoneHref}`}>{contact.contactPhone}</a>
              {contact.physicalAddress.trim() && <p className="whitespace-pre-line text-stone-600">{contact.physicalAddress.trim()}</p>}
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
