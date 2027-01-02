import type { ComingSoonItemDto } from '@/api/catalog';
import { Section } from '@/components/common/section';
import { rowsBox } from '@/components/common/page';
import { useLocale, useTranslations } from 'next-intl';
import { subjectName } from '@/shared/lib/format';
import { useDateFormat } from '@/lib/use-date-format';

/** "Coming soon" courses and subjects, with the month they are expected (S-CAT-05). */
export function ComingSoonRow({ items }: { items: readonly ComingSoonItemDto[] }) {
  const t = useTranslations('home');
  const locale = useLocale();
  const formatDate = useDateFormat();
  if (items.length === 0) return null;

  return (
    <Section id="coming-soon" title={t('comingSoonTitle')} className="gap-4">
      <ul className={rowsBox}>
        {items.map((item) => {
          const details = [
            item.subject ? subjectName(item.subject, locale) : null,
            item.description,
          ]
            .filter(Boolean)
            .join('. ');
          return (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-4"
            >
              <div className="min-w-0 flex-[1_1_17.5rem]">
                <h3 className="text-ui font-semibold">{item.title}</h3>
                {details ? <p className="text-sm text-text-muted">{details}</p> : null}
              </div>
              {item.expectedLaunch ? (
                <p className="text-sm">
                  {t('comingSoonLaunch', {
                    date: formatDate(`${item.expectedLaunch}T00:00:00Z`, {
                      year: 'numeric',
                      month: 'long',
                      timeZone: 'UTC',
                    }),
                  })}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
