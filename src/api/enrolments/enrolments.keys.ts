export const enrolmentKeys = {
  continueLearning: (userId: string) => ['continue-learning', userId] as const,
  myCourses: (userId: string) => ['my-courses', userId] as const,
  outline: (courseId: string) => ['outline', courseId] as const,
  courseProgress: (courseId: string) => ['course-progress', courseId] as const,
  weakAreas: (courseId: string) => ['weak-areas', courseId] as const,
  studyStreak: (userId: string) => ['study-streak', userId] as const,
};
