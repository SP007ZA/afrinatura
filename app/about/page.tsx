import Image from 'next/image';
import { DEFAULT_ABOUT_PAGE, getEditableSitePage } from '@/lib/site-ui-content';

type AboutBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'subheading'; text: string }
  | { type: 'list'; items: string[] };

type AboutSection = {
  title: string;
  blocks: AboutBlock[];
};

function parseAboutContent(content: string): AboutSection[] {
  const sections: AboutSection[] = [];
  let section: AboutSection = { title: '', blocks: [] };
  let paragraph: string[] = [];
  let list: string[] = [];

  function flushParagraph() {
    if (paragraph.length) {
      section.blocks.push({ type: 'paragraph', text: paragraph.join('\n') });
      paragraph = [];
    }
  }

  function flushList() {
    if (list.length) {
      section.blocks.push({ type: 'list', items: list });
      list = [];
    }
  }

  for (const line of content.split(/\r?\n/)) {
    if (line.startsWith('## ')) {
      flushParagraph();
      flushList();
      if (section.title || section.blocks.length) sections.push(section);
      section = { title: line.slice(3).trim(), blocks: [] };
    } else if (line.startsWith('### ')) {
      flushParagraph();
      flushList();
      section.blocks.push({ type: 'subheading', text: line.slice(4).trim() });
    } else if (line.startsWith('- ')) {
      flushParagraph();
      list.push(line.slice(2).trim());
    } else if (!line.trim()) {
      flushParagraph();
      flushList();
    } else {
      flushList();
      paragraph.push(line);
    }
  }

  flushParagraph();
  flushList();
  if (section.title || section.blocks.length) sections.push(section);
  return sections;
}

function renderInline(text: string) {
  return text.split(/(\*\*.*?\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={index}>{part.slice(2, -2)}</strong>
      : part
  );
}

export default async function AboutPage() {
  const page = await getEditableSitePage('about');
  const sections = parseAboutContent(page?.content ?? DEFAULT_ABOUT_PAGE.content);
  const renderSection = (entry: AboutSection, key: string) => (
    <section key={key} className={entry.title === 'More than a brand. A way of living.' ? 'border-t border-brand/10 pt-8' : ''}>
      {entry.title && <h2 className="font-serif text-2xl text-brand">{entry.title}</h2>}
      <div className={entry.title ? 'mt-3 space-y-3' : 'space-y-3'}>
        {entry.blocks.map((block, blockIndex) => {
          if (block.type === 'list') {
            return (
              <ul key={blockIndex} className="grid gap-2 sm:grid-cols-2">
                {block.items.map((item) => (
                  <li key={item} className="rounded-xl border border-brand/10 bg-white px-4 py-3">{renderInline(item)}</li>
                ))}
              </ul>
            );
          }
          if (block.type === 'subheading') {
            return <p key={blockIndex} className="font-serif text-xl text-brand">{renderInline(block.text)}</p>;
          }
          const intro = entry.title === 'AfriNatura';
          return <p key={blockIndex} className={intro ? 'max-w-4xl text-lg leading-8' : 'leading-7'}>{renderInline(block.text)}</p>;
        })}
      </div>
    </section>
  );

  return (
    <main className="bg-white">
      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-6 md:py-16">
        <div className="grid items-center gap-8 md:grid-cols-[1fr_320px]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold-dark">About us</p>
            <h1 className="mt-3 font-serif text-4xl text-brand sm:text-5xl">{page?.title ?? DEFAULT_ABOUT_PAGE.title}</h1>
          </div>
          <Image src="/images/afrinatura-logo.png" alt="AfriNatura — Rooted in Wellness. Inspired by Nature." width={700} height={231} className="mx-auto h-auto w-full max-w-xs object-contain" priority />
        </div>

        <div className="mt-10 space-y-10 text-stone-700">
          {sections.map((entry, sectionIndex) => {
            if (entry.title === 'Our mission' && sections[sectionIndex - 1]?.title === 'Our vision') return null;
            if (entry.title === 'Our vision' && sections[sectionIndex + 1]?.title === 'Our mission') {
              return (
                <div key="vision-mission" className="grid gap-8 md:grid-cols-2">
                  {renderSection(entry, 'vision')}
                  {renderSection(sections[sectionIndex + 1], 'mission')}
                </div>
              );
            }
            return renderSection(entry, `${sectionIndex}-${entry.title}`);
          })}
        </div>
      </section>
    </main>
  );
}
