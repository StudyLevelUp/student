export const catalogKeys = {
  subjects: ['subjects'] as const,
  /** The course page for a signed-in viewer (enrolment state included). */
  course: (courseRef: string, userId: string | null) => ['course', courseRef, userId] as const,
  pricing: (courseId: string) => ['course-pricing', courseId] as const,
  reviews: (courseId: string) => ['course-reviews', courseId] as const,
  lessonPreview: (lessonId: string) => ['lesson-preview', lessonId] as const,
  districts: ['districts'] as const,
  schools: (districtId: number, q: string) => ['schools', districtId, q] as const,
};
