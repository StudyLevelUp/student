import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/ui/components/accordion';
import { getFormatter, getTranslations } from 'next-intl/server';
import { heading } from './parts';

const QUESTIONS = ['free', 'account', 'subjects', 'teachers', 'device'] as const;

export async function Faq({ subjects }: { subjects: readonly string[] }) {
  const t = await getTranslations('landing.faq');
  const format = await getFormatter();
  const names = format.list(subjects, { type: 'conjunction' });
  return (
    <section aria-labelledby="faq-title" className="flex flex-col gap-6">
      <h2 id="faq-title" className={heading}>
        {t('title')}
      </h2>
      <Accordion
        type="single"
        collapsible
        className="rounded-card border border-border bg-surface px-4 md:px-7"
      >
        {QUESTIONS.filter((key) => key !== 'subjects' || subjects.length > 0).map((key) => (
          <AccordionItem key={key} value={key}>
            <AccordionTrigger className="min-h-15 text-base">{t(`${key}Q`)}</AccordionTrigger>
            <AccordionContent className="max-w-[70ch] pb-5 text-ui leading-relaxed text-text-muted">
              {key === 'subjects' ? t('subjectsA', { subjects: names }) : t(`${key}A`)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
