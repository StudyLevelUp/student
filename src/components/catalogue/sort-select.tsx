'use client';

import { useRouter } from '@/i18n/navigation';
import { catalogueHref, type CatalogueParams } from '@/lib/catalogue-params';
import { Select } from '@/ui/components/form-controls';
import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

/** Newest / Highest rated (S-CAT-04). */
export function SortSelect({ params, pathname }: { params: CatalogueParams; pathname: string }) {
  const t = useTranslations('catalogue');
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex items-center gap-2.5">
      <label htmlFor="sort" className="text-sm whitespace-nowrap text-text-muted">
        {t('sortLabel')}
      </label>
      <Select
        id="sort"
        value={params.sort}
        aria-busy={pending || undefined}
        className="w-44"
        onChange={(event) => {
          const sort = event.target.value === 'rating' ? 'rating' : 'newest';
          startTransition(() => {
            router.push(catalogueHref(pathname, { ...params, sort, page: 1 }), { scroll: false });
          });
        }}
      >
        <option value="newest">{t('sortNewest')}</option>
        <option value="rating">{t('sortRating')}</option>
      </Select>
    </div>
  );
}
