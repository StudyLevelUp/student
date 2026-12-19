import { NotFoundContent } from '@/components/common/not-found-content';

/** 404 inside the browsing layout, so the header and navigation stay. */
export default function NotFound() {
  return <NotFoundContent />;
}
