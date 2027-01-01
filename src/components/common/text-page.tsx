import { brand } from '@/config/brand';
import type { ReactNode } from 'react';
import { PageFrame, PageHeader } from './page';

export interface TextSection {
  id: string;
  title: string;
  /** One paragraph per line; lines that start with "- " make a list. */
  text: string;
}

/** The support address inside a text becomes a link. */
function withEmailLink(line: string): ReactNode {
  const [before = '', ...rest] = line.split(brand.supportEmail);
  if (rest.length === 0) return line;
  return (
    <>
      {before}
      <a href={`mailto:${brand.supportEmail}`} className="underline underline-offset-4">
        {brand.supportEmail}
      </a>
      {rest.join(brand.supportEmail)}
    </>
  );
}

function SectionText({ text }: { text: string }) {
  const lines = text.split('\n');
  const points = lines.filter((line) => line.startsWith('- '));
  const paragraphs = lines.filter((line) => !line.startsWith('- '));
  return (
    <div className="flex max-w-[72ch] flex-col gap-3 leading-relaxed">
      {points.length > 0 ? (
        <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-text-muted">
          {points.map((point) => (
            <li key={point}>{withEmailLink(point.slice(2))}</li>
          ))}
        </ul>
      ) : null}
      {paragraphs.map((paragraph) => (
        <p key={paragraph}>{withEmailLink(paragraph)}</p>
      ))}
    </div>
  );
}

/** About, Privacy and Terms: each part's title on the left, its text beside it. */
export function TextPage({
  title,
  lead,
  updated,
  sections,
  children,
}: {
  title: string;
  lead: string;
  updated?: string;
  sections: readonly TextSection[];
  children?: ReactNode;
}) {
  return (
    <PageFrame className="md:gap-8">
      <PageHeader title={title}>
        <p className="mt-1 max-w-[72ch] leading-relaxed">{lead}</p>
        {updated ? <p className="mt-1 text-sm text-text-muted">{updated}</p> : null}
      </PageHeader>
      <div className="divide-y divide-border border-t border-border">
        {sections.map((section) => (
          <section
            key={section.id}
            aria-labelledby={`${section.id}-title`}
            className="grid gap-2 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-8 md:py-7"
          >
            <h2 id={`${section.id}-title`} className="text-lg leading-snug font-semibold">
              {section.title}
            </h2>
            <SectionText text={section.text} />
          </section>
        ))}
      </div>
      {children}
    </PageFrame>
  );
}
