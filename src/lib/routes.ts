/** Route builders, so links are written in one place. */
export const routes = {
  courses: '/courses',
  course: (slug: string) => `/courses/${slug}`,
  tutor: (tutorId: string) => `/tutors/${tutorId}`,
  /** Opens the course where the student left off. */
  learn: (courseId: string) => `/learn/${courseId}`,
  lesson: (courseId: string, lessonId: string) => `/learn/${courseId}/${lessonId}`,
  quiz: (courseId: string, quizId: string) => `/learn/${courseId}/quiz/${quizId}`,
  attempt: (attemptId: string) => `/quiz/attempts/${attemptId}`,
  attemptResult: (attemptId: string) => `/quiz/attempts/${attemptId}/result`,
  attemptReview: (attemptId: string) => `/quiz/attempts/${attemptId}/review`,
  myCourses: '/my-courses',
  courseProgress: (courseId: string) => `/my-courses/${courseId}`,
  profile: '/profile',
  /** Buy a paid course: price, promo code, place the order. */
  checkout: (courseId: string) => `/checkout/${courseId}`,
  orders: '/orders',
  order: (orderId: string) => `/orders/${orderId}`,
};
