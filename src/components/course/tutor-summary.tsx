import type { CourseTutorDto } from '@/api/catalog';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { BadgeCheck, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { QualificationList } from '@/shared/components/qualification-list';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { routes } from '@/lib/routes';

/** "Your tutor" on the course page (S-CRS-03). */
export function TutorSummary({ tutor }: { tutor: CourseTutorDto }) {
  const t = useTranslations();
  return (
    <section aria-labelledby="course-tutor" className="flex flex-col gap-4">
      <h2
        id="course-tutor"
        className="scroll-mt-32 text-xl font-semibold tracking-[-0.02em] md:text-[1.375rem]"
      >
        {t('course.tutorTitle')}
      </h2>
      <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5">
        <div className="flex items-center gap-4">
          <TutorAvatar name={tutor.displayName} photoUrl={tutor.photoUrl} />
          <div className="flex flex-col gap-1">
            <p className="text-lg font-semibold">{tutor.displayName}</p>
            {tutor.isVerified ? (
              <Badge tone="success" className="self-start">
                <BadgeCheck aria-hidden="true" className="size-4" />
                {t('common.verified')}
              </Badge>
            ) : null}
            {tutor.teachingExperienceYears ? (
              <p className="text-sm text-text-muted">
                {t('course.experience', { years: tutor.teachingExperienceYears })}
              </p>
            ) : null}
          </div>
        </div>
        {tutor.bio ? <p className="line-clamp-4 whitespace-pre-line">{tutor.bio}</p> : null}
        {tutor.qualifications.length > 0 ? (
          <div className="flex flex-col gap-2">
            <h3 className="font-semibold">{t('course.qualificationsTitle')}</h3>
            <QualificationList qualifications={tutor.qualifications.slice(0, 3)} />
          </div>
        ) : null}
        <Link
          href={routes.tutor(tutor.id)}
          className="inline-flex min-h-11 items-center gap-1 self-start font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('course.viewTutor')}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </section>
  );
}
