import { getEditableSitePage } from '@/lib/site-ui-content';

export default async function FAQPage() {
  const page = await getEditableSitePage('faq');
  const entries = (page?.content ?? '').split(/\n\s*\n/).filter(Boolean);
  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">Customer care</p>
      <h1 className="mt-2 font-serif text-4xl text-brand">{page?.title ?? 'Frequently asked questions'}</h1>
      <div className="mt-8 space-y-3">
        {entries.map((entry, index) => {
          const [question, ...answer] = entry.split('\n');
          return (
            <details key={`${index}-${question}`} className="rounded-xl border border-brand/10 bg-white p-5">
              <summary className="cursor-pointer font-semibold text-brand">{question}</summary>
              <p className="mt-3 whitespace-pre-line leading-7 text-stone-600">{answer.join('\n')}</p>
            </details>
          );
        })}
        {!entries.length && <p className="text-stone-600">No FAQs have been added yet.</p>}
      </div>
    </div>
  );
}
