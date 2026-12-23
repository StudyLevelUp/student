'use client';

import { useAuth } from '@/api/auth';
import { Link, usePathname } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { Skeleton } from '@/ui/components/skeleton';
import { BookOpen, LogOut, MessageSquareHeart, Receipt, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FeedbackDialog } from '@/shared/components/feedback-dialog';
import { markFeedbackSent } from '@/components/feedback/feedback-prompt';
import { useSignOut } from '@/components/auth/use-sign-out';
import { loginHref } from '@/shared/lib/return-to';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { displayName } from '@/shared/lib/user';
import { useStudentProfile } from '@/api/profile';

/** Avatar menu when signed in (desktop); Log in / Register otherwise. */
export function AccountControls() {
  const t = useTranslations('nav');
  const { status, user } = useAuth();
  const pathname = usePathname();
  const signOut = useSignOut();
  // The query profile settings updates, so a new photo shows here at once.
  const profile = useStudentProfile();
  // Outside the menu: the menu's content unmounts as it closes.
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  if (status === 'restoring') {
    return <Skeleton className="hidden size-11 rounded-full md:block" />;
  }

  if (status === 'anonymous') {
    const onAuthPage = pathname === '/login' || pathname === '/register';
    return (
      // Phones show Register here; Log in is in the bottom bar.
      <div className="flex items-center gap-1 md:gap-2">
        <Button asChild variant="ghost" className="hidden md:inline-flex">
          <Link href={onAuthPage ? '/login' : loginHref(pathname)}>{t('logIn')}</Link>
        </Button>
        {pathname === '/register' ? null : (
          <Button asChild size="sm" className="md:min-h-10 md:px-4 md:text-ui">
            <Link href="/register">{t('register')}</Link>
          </Button>
        )}
      </div>
    );
  }

  const name = displayName(user);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={t('account')}
          className="hidden shrink-0 rounded-full ring-offset-2 transition-shadow hover:ring-2 hover:ring-primary-soft md:inline-flex"
        >
          <TutorAvatar name={name} photoUrl={profile.data?.photoUrl ?? null} size="sm" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          onCloseAutoFocus={(event) => {
            // Let the feedback dialog keep focus instead of the avatar button.
            if (feedbackOpen) event.preventDefault();
          }}
        >
          {name ? <DropdownMenuLabel>{t('signedInAs', { name })}</DropdownMenuLabel> : null}
          <DropdownMenuItem asChild>
            <Link href="/my-courses">
              <BookOpen aria-hidden="true" />
              {t('myCourses')}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/orders">
              <Receipt aria-hidden="true" />
              {t('orders')}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/profile">
              <UserRound aria-hidden="true" />
              {t('profile')}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              setFeedbackOpen(true);
            }}
          >
            <MessageSquareHeart aria-hidden="true" />
            {t('feedback')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void signOut()}>
            <LogOut aria-hidden="true" />
            {t('logOut')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <FeedbackDialog
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
        onSent={markFeedbackSent}
      />
    </>
  );
}
