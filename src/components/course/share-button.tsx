'use client';

import { brand } from '@/config/brand';
import { Button } from '@/ui/components/button';
import { toast } from '@/ui/components/toaster';
import { Share } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Web Share API on phones, copy-link fallback elsewhere (S-CRS-07). */
export function ShareButton({
  title,
  text: shareText,
  variant = 'ghost',
}: {
  title: string;
  text?: string;
  variant?: 'ghost' | 'outline';
}) {
  const t = useTranslations('course');

  const share = async () => {
    const url = window.location.href;
    const text = shareText ?? t('shareText', { title, app: brand.name });
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success(t('linkCopied'));
    } catch (error) {
      // The student closed the share sheet: not an error.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      toast.error(t('shareFailed'));
    }
  };

  return (
    <Button
      variant={variant}
      className={variant === 'ghost' ? '-mx-2 px-2' : undefined}
      onClick={() => void share()}
    >
      <Share aria-hidden="true" className="size-4" />
      {t('share')}
    </Button>
  );
}
