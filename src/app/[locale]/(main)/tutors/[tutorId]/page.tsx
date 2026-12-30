import { TutorProfileView } from '@/shared/components/tutor-profile-view';
import { getPathname } from '@/i18n/navigation';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { CourseGrid } from '@/components/catalogue/course-card';
import { ShareButton } from '@/components/course/share-button';
import { brand } from '@/config/brand';
import { routes } from '@/lib/routes';
import { getTutor, parseId } from '@/lib/server-api';

async function load(tutorIdParam: string) {
  const tutorId = parseId(tutorIdParam);
  return tutorId === null ? null : getTutor(tutorId);
}

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/tutors/[tutorId]'>): Promise<Metadata> {
  const tutor = await load((await params).tutorId);
  if (!tutor) return {};
  const t = await getTranslations('tutor');
  const locale = await getLocale();
  return {
    title: t('metaTitle', { name: tutor.displayName }),
    description: tutor.bio?.slice(0, 160) ?? undefined,
    alternates: { canonical: getPathname({ href: routes.tutor(tutor.id), locale }) },
  };
}

/** Tutor public profile (S-CRS-03, T-PRO-04). */
export default async function TutorPage({ params }: PageProps<'/[locale]/tutors/[tutorId]'>) {
  const tutor = await load((await params).tutorId);
  if (!tutor) notFound();

  const t = await getTranslations('tutor');
  return (
    <TutorProfileView
      tutor={tutor}
      courses={<CourseGrid courses={tutor.courses} columns={2} />}
      share={
        <ShareButton
          variant="outline"
          title={tutor.displayName}
          text={t('shareText', { name: tutor.displayName, app: brand.name })}
        />
      }
    />
  );
}
