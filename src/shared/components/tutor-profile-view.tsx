import type { TutorPublicProfileDto } from '@/api/catalog';
import { Link } from '@/i18n/navigation';
import { Award, BadgeCheck, ChevronRight, ExternalLink, Star } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { subjectName } from '../lib/format';
import { subjectVisual } from '../lib/subject-visual';
import { QualificationList } from './qualification-list';
import { TutorAvatar } from './tutor-avatar';

/** Rating, courses, lessons and years, worked out from the tutor's published courses. */
function tutorStats(tutor: TutorPublicProfileDto) {
  const ratings = tutor.courses.reduce((sum, course) => sum + course.ratingCount, 0);
  const weighted = tutor.courses.reduce(
    (sum, course) => sum + course.averageRating * course.ratingCount,
    0,
  );
  return {
    ratings,
    average: ratings > 0 ? weighted / ratings : 0,
    courses: tutor.courses.length,
    lessons: tutor.courses.reduce((sum, course) => sum + course.lessonCount, 0),
  };
}

const sectionTitle = 'text-xl font-semibold tracking-[-0.02em] md:text-[1.375rem]';
const sideCard =
  'flex flex-col gap-3 rounded-card border border-border bg-surface p-5 md:px-[22px]';

/**
 * A tutor's public profile, exactly as students see it (S-CRS-03, T-PRO-04).
 * `courses` is the app's own course list (the cards link differently per app);
 * `share` is the app's share button, if it has one.
 */
export function TutorProfileView({
  tutor,
  courses,
  share,
}: {
  tutor: TutorPublicProfileDto;
  courses: ReactNode;
  share?: ReactNode;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const format = useFormatter();
  const stats = tutorStats(tutor);
  const average = format.number(stats.average, { maximumFractionDigits: 1 });

  const statItems = [
    ...(stats.ratings > 0
      ? [
          {
            key: 'rating',
            value: (
              <>
                {average}
                <Star aria-hidden="true" className="size-5 fill-accent text-accent" />
              </>
            ),
            label: t('tutor.stats.ratings', { count: stats.ratings }),
          },
        ]
      : []),
    {
      key: 'courses',
      value: stats.courses,
      label: t('tutor.stats.courses', { count: stats.courses }),
    },
    {
      key: 'lessons',
      value: stats.lessons,
      label: t('tutor.stats.lessons', { count: stats.lessons }),
    },
    ...(tutor.teachingExperienceYears
      ? [
          {
            key: 'years',
            value: tutor.teachingExperienceYears,
            label: t('tutor.stats.years', { count: tutor.teachingExperienceYears }),
          },
        ]
      : []),
  ];

  return (
    <div className="-mb-16 pb-16">
      <header className="relative isolate overflow-hidden border-b border-border bg-surface">
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 -z-10 hidden size-full md:block"
        >
          <path
            d="M760 260C980 150 1190 110 1460 120"
            stroke="#1C3AA9"
            strokeOpacity=".07"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="M840 290C1050 190 1240 160 1460 170"
            stroke="#C99A2E"
            strokeOpacity=".3"
            strokeWidth="2"
            fill="none"
          />
        </svg>
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 pt-5 pb-7 md:px-6 md:pb-9">
          <nav
            aria-label={t('tutor.breadcrumb')}
            className="hidden text-sm text-text-muted md:block"
          >
            <ol className="flex flex-wrap items-center gap-1">
              <li>
                <Link
                  href="/courses"
                  className="underline-offset-4 hover:text-text hover:underline"
                >
                  {t('tutor.breadcrumb')}
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="size-3.5" />
              </li>
              <li aria-current="page" className="text-text">
                {tutor.displayName}
              </li>
            </ol>
          </nav>

          <div className="flex flex-col items-center gap-6 text-center md:flex-row md:items-center md:gap-7 md:text-left">
            <span className="inline-flex shrink-0 rounded-full shadow-[0_0_0_4px_var(--color-surface),0_10px_30px_-12px_rgb(11_18_32/0.45)]">
              <TutorAvatar name={tutor.displayName} photoUrl={tutor.photoUrl} size="lg" priority />
            </span>

            <div className="flex min-w-0 flex-1 flex-col items-center gap-2.5 md:items-start">
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 md:justify-start">
                <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.025em] md:text-[2.375rem]">
                  {tutor.displayName}
                </h1>
                {tutor.isVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-[0.8125rem] font-semibold text-success">
                    <BadgeCheck aria-hidden="true" className="size-4" />
                    {t('tutor.verifiedTutor')}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 text-text-muted md:justify-start">
                {tutor.subjects.map((subject) => {
                  const visual = subjectVisual(subject.code);
                  const Icon = visual.icon;
                  return (
                    <span
                      key={subject.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft py-0.5 pr-3 pl-1 text-[0.8125rem] font-medium text-primary"
                    >
                      <span
                        aria-hidden="true"
                        className={`inline-flex size-5 items-center justify-center rounded-full text-on-primary ${visual.className}`}
                      >
                        <Icon className="size-3" strokeWidth={2.25} />
                      </span>
                      {subjectName(subject, locale)}
                    </span>
                  );
                })}
                {tutor.teachingExperienceYears ? (
                  <span className="text-[0.9375rem]">
                    {t('course.experience', { years: tutor.teachingExperienceYears })}
                  </span>
                ) : null}
              </div>
              {tutor.socialLinks.length > 0 || share ? (
                <div className="mt-1 flex flex-wrap justify-center gap-2 md:justify-start">
                  {tutor.socialLinks.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex min-h-11 items-center gap-2 rounded-control border border-border-strong bg-surface px-3.5 text-sm font-semibold transition-colors hover:bg-surface-muted md:min-h-10"
                    >
                      <ExternalLink aria-hidden="true" className="size-4" />
                      {t(`tutor.social.${link.platform}`)}
                    </a>
                  ))}
                  {share}
                </div>
              ) : null}
            </div>

            <dl
              aria-label={t('tutor.stats.label')}
              className="grid w-full grid-cols-3 rounded-card border border-border py-3 md:flex md:w-auto md:rounded-none md:border-0 md:py-0"
            >
              {statItems.map((item, index) => (
                <div
                  key={item.key}
                  className={`flex flex-col items-center gap-0.5 px-2 md:items-start md:border-l md:border-border md:px-6 ${
                    index > 0 ? 'border-l border-border' : ''
                  } ${index > 2 ? 'hidden md:flex' : ''}`}
                >
                  <dt className="order-2 text-xs text-text-muted md:text-[0.8125rem]">
                    {item.label}
                  </dt>
                  <dd
                    className="order-1 inline-flex items-center gap-1.5 text-xl leading-tight font-semibold tracking-[-0.02em] md:text-[1.625rem]"
                    data-numeric
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-7 md:px-6 md:py-9 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <div className="flex min-w-0 flex-col gap-10">
          {tutor.bio ? (
            <section aria-labelledby="tutor-about" className="flex flex-col gap-3">
              <h2 id="tutor-about" className={sectionTitle}>
                {t('tutor.about', { name: tutor.displayName })}
              </h2>
              <p className="text-[1.0625rem] leading-[1.75] whitespace-pre-line">{tutor.bio}</p>
            </section>
          ) : null}
          {tutor.teachingExperience ? (
            <section aria-labelledby="tutor-experience" className="flex flex-col gap-3">
              <h2 id="tutor-experience" className={sectionTitle}>
                {t('tutor.experienceTitle')}
              </h2>
              <p className="rounded-card border border-border bg-surface px-5 py-4 leading-[1.75] whitespace-pre-line md:px-[22px]">
                {tutor.teachingExperience}
              </p>
            </section>
          ) : null}
          <section aria-labelledby="tutor-courses" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="tutor-courses" className={sectionTitle}>
                {t('tutor.coursesTitle', { name: tutor.displayName })}
              </h2>
              {tutor.courses.length > 0 ? (
                <span className="text-sm text-text-muted">
                  {t('tutor.coursesCount', { count: tutor.courses.length })}
                </span>
              ) : null}
            </div>
            {tutor.courses.length > 0 ? (
              courses
            ) : (
              <p className="rounded-card bg-surface-muted px-4 py-3 text-text-muted">
                {t('tutor.noCourses')}
              </p>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          {tutor.qualifications.length > 0 ? (
            <section aria-labelledby="tutor-qualifications" className={sideCard}>
              <h2 id="tutor-qualifications" className="text-[1.0625rem] font-semibold">
                {t('course.qualificationsTitle')}
              </h2>
              <QualificationList qualifications={tutor.qualifications} />
            </section>
          ) : null}
          {tutor.achievements.length > 0 ? (
            <section aria-labelledby="tutor-achievements" className={sideCard}>
              <h2 id="tutor-achievements" className="text-[1.0625rem] font-semibold">
                {t('tutor.achievementsTitle')}
              </h2>
              <ul className="flex flex-col gap-2.5">
                {tutor.achievements.map((item) => (
                  <li key={item.id} className="flex gap-3 rounded-control bg-accent-soft p-3.5">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-control bg-surface">
                      <Award aria-hidden="true" className="size-[18px] text-accent-dark" />
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="leading-snug font-semibold">{item.title}</p>
                      {item.description ? (
                        <p className="text-sm text-text-muted">{item.description}</p>
                      ) : null}
                      {item.achievedYear ? (
                        <p className="text-[0.8125rem] font-semibold text-accent-dark" data-numeric>
                          {item.achievedYear}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
