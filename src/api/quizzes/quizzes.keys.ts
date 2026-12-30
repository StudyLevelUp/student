export const quizKeys = {
  quizCourse: (userId: string, quizId: string) => ['quiz-course', userId, quizId] as const,
  quiz: (quizId: string) => ['quiz', quizId] as const,
  quizAttempts: (quizId: string) => ['quiz-attempts', quizId] as const,
  attempt: (attemptId: string) => ['attempt', attemptId] as const,
  attemptReview: (attemptId: string) => ['attempt-review', attemptId] as const,
};
