import { cn } from '@/ui/lib/utils';
import Image from 'next/image';
import { initials } from '../lib/user';

/**
 * A person's photo (signed URL), or their initials on black. Used for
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
  /** `menu`: centred on the icon column of the side menu. */
  size?: 'menu' | 'xs' | 'xsm' | 'sm' | 'md' | 'lg' | 'xl';
  priority?: boolean;
}) {
  const box = {
    menu: 'size-7 text-[0.625rem]',
    xs: 'size-6 text-[10px]',
    xsm: 'size-9 text-[0.8125rem]',
    sm: 'size-11 text-sm',
    md: 'size-14 text-base',
    lg: 'size-20 text-2xl',
    xl: 'size-28 text-4xl',
  }[size];
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold tracking-tight text-on-primary',
        box,
      )}
    >
      {photoUrl ? (
        <Image
          src={photoUrl}
          alt=""
          fill
          sizes={
            {
              menu: '28px',
              xs: '24px',
              xsm: '36px',
              sm: '44px',
              md: '64px',
              lg: '96px',
              xl: '112px',
            }[size]
          }
          preload={priority}
          unoptimized
          className="object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials(name)}</span>
      )}
    </span>
  );
}
