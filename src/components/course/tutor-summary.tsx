import type { CourseTutorDto } from '@/api/catalog';
import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { BadgeCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { sectionLink } from '@/components/common/page';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { routes } from '@/lib/routes';
import { sectionTitle } from './section-title';

/** "Your tutor" on the course page (S-CRS-03). */
export function TutorSummary({ tutor }: { tutor: CourseTutorDto }) {
  const t = useTranslations();
  return (
    <section aria-labelledby="course-tutor" className="flex flex-col gap-4">
      <h2 id="course-tutor" className={sectionTitle}>
        {t('course.tutorTitle')}
      </h2>
      <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:flex-row">
        <TutorAvatar name={tutor.displayName} photoUrl={tutor.photoUrl} />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <div>
            <h3 className="text-ui font-semibold">{tutor.displayName}</h3>
            <p className="flex flex-wrap items-center gap-x-3 text-sm text-text-muted">
              {tutor.teachingExperienceYears ? (
                <span>{t('course.experience', { years: tutor.teachingExperienceYears })}</span>
              ) : null}
              {tutor.isVerified ? (
                <span className="inline-flex items-center gap-1">
                  <BadgeCheck aria-hidden="true" className="size-4 text-text" />
                  {t('tutor.verifiedQualification', { app: brand.name })}
                </span>
              ) : null}
            </p>
          </div>
          {tutor.bio ? (
            <p className="line-clamp-4 max-w-[70ch] text-ui whitespace-pre-line">{tutor.bio}</p>
          ) : null}
          {tutor.qualifications.length > 0 ? (
            <ul className="text-sm text-text-muted">
              {tutor.qualifications.slice(0, 3).map((item) => (
                <li key={item.id}>
                  {[item.title, item.fieldOfStudy, item.institution].filter(Boolean).join(', ')}
                </li>
              ))}
            </ul>
          ) : null}
          <Link href={routes.tutor(tutor.id)} className={sectionLink}>
            {t('course.viewTutor')}
          </Link>
        </div>
      </div>
    </section>
  );
}
