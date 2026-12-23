import type { PublicQualificationDto } from '@/api/catalog';
import { brand } from '@/config/brand';
import { BadgeCheck, GraduationCap } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Qualifications with a "checked by the team" mark where verified (T-QUA-07). */
export function QualificationList({
  qualifications,
}: {
  qualifications: readonly PublicQualificationDto[];
}) {
  const t = useTranslations('tutor');
  return (
    <ul className="flex flex-col divide-y divide-border">
      {qualifications.map((item) => (
        <li key={item.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-control bg-primary-soft">
            <GraduationCap aria-hidden="true" className="size-[18px] text-primary" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="leading-snug font-semibold">
              {item.title}
              {item.fieldOfStudy ? ` · ${item.fieldOfStudy}` : ''}
            </span>
            <span className="text-sm text-text-muted">
              {t(`qualificationType.${item.qualificationType}`)} · {item.institution} ·{' '}
              {item.isCurrentlyStudying
                ? t('currentlyStudying')
                : item.endYear && item.endYear !== item.startYear
                  ? t('years', { start: item.startYear, end: item.endYear })
                  : item.startYear}
            </span>
            {item.isVerified ? (
              <span className="mt-1 inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-success">
                <BadgeCheck aria-hidden="true" className="size-4" />
                {t('verifiedQualification', { app: brand.name })}
              </span>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
