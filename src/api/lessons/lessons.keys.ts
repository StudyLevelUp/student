export const lessonKeys = {
  lesson: (lessonId: string) => ['lesson', lessonId] as const,
  playback: (lessonId: string) => ['playback', lessonId] as const,
};
