import { cn } from '@/ui/lib/utils';
import Image from 'next/image';
import { initial } from '../lib/user';

/**
 * A person's photo (signed URL), or their initial on the brand colour. Used for
 * tutors on their profiles and for the signed-in person in the account menus.
 */
export function TutorAvatar({
  name,
  photoUrl,
  size = 'md',
  priority = false,
}: {
  name: string | null;
  photoUrl: string | null;
  size?: 'xs' | 'xsm' | 'sm' | 'md' | 'lg';
  priority?: boolean;
}) {
  const box = {
    xs: 'size-6 text-[11px]',
    xsm: 'size-8 text-sm',
    sm: 'size-11 text-base',
    md: 'size-16 text-xl',
    lg: 'size-24 text-3xl',
  }[size];
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft font-semibold text-primary-hover',
        box,
      )}
    >
      {photoUrl ? (
        <Image
          src={photoUrl}
          alt=""
          fill
          sizes={{ xs: '24px', xsm: '32px', sm: '44px', md: '64px', lg: '96px' }[size]}
          preload={priority}
          unoptimized
          className="object-cover"
        />
      ) : (
        <span aria-hidden="true">{initial(name)}</span>
      )}
    </span>
  );
}
