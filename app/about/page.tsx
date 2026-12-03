import Image from 'next/image';
import { getEditableSitePage } from '@/lib/site-ui-content';

export default async function AboutPage() {
  const page = await getEditableSitePage('about');
  return (
    <main>
      <section className="brand-gradient text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:px-6 md:grid-cols-2">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-light">Our story</p>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl">{page?.title ?? 'Rooted in Africa. Made for wellness.'}</h1>
            <p className="mt-5 whitespace-pre-line text-lg leading-8 text-brand-soft">
              {page?.content ?? 'Afrinatura brings traditional botanical knowledge together with thoughtful modern formulation, creating natural supplements for everyday health and balance.'}
            </p>
          </div>
          <Image src="/africanatura-logo.jpg" alt="Afrinatura" width={700} height={700} className="mx-auto h-auto w-full max-w-md rounded-3xl bg-white p-5" />
        </div>
      </section>
    </main>
  );
}
