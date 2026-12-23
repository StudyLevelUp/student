import { catalogKeys } from './catalog/catalog.keys';
import { enrolmentKeys } from './enrolments/enrolments.keys';
import { lessonKeys } from './lessons/lessons.keys';
import { noteKeys } from './notes/notes.keys';
import { orderKeys } from './orders/orders.keys';
import { profileKeys } from './profile/profile.keys';
import { quizKeys } from './quizzes/quizzes.keys';
import { reviewKeys } from './reviews/reviews.keys';

/**
 * Every TanStack Query key of the Student App in one object. Each API area
 * owns its keys (`<area>/<area>.keys.ts`); this only collects them for code
 * that touches several areas' caches. Keys of personal data include the
 * user id or a course/lesson the student is enrolled in.
 */
export const queryKeys = {
  ...catalogKeys,
  ...profileKeys,
  ...enrolmentKeys,
  ...lessonKeys,
  ...noteKeys,
  ...quizKeys,
  ...reviewKeys,
  ...orderKeys,
};
