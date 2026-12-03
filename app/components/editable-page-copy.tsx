import { getEditableSitePage } from '@/lib/site-ui-content';

export async function EditablePageCopy({
  slug,
  fallbackTitle,
  fallbackContent,
  eyebrow,
}: {
  slug: string;
  fallbackTitle: string;
  fallbackContent: string;
  eyebrow?: string;
}) {
  const page = await getEditableSitePage(slug);
  const title = page?.title ?? fallbackTitle;
  const content = page?.content ?? fallbackContent;

  return (
    <article className="mx-auto max-w-3xl px-5 py-12 sm:px-6">
      {eyebrow && <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">{eyebrow}</p>}
      <h1 className="mt-2 font-serif text-4xl text-brand">{title}</h1>
      <div className="mt-6 space-y-5 leading-7 text-stone-600">
        {content.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => (
          <p key={`${index}-${paragraph.slice(0, 20)}`} className="whitespace-pre-line">{paragraph}</p>
        ))}
      </div>
    </article>
  );
}
