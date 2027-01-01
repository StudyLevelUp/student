'use client';

import { useAuth } from '@/api/auth';
import { brand } from '@/config/brand';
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
import { ChevronsUpDown, Languages, LogOut, MessageSquare, Receipt, UserRound } from 'lucide-react';
import { cn } from '@/ui/lib/utils';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FeedbackDialog } from '@/shared/components/feedback-dialog';
import { markFeedbackSent } from '@/components/feedback/feedback-prompt';
import { LanguageSwitcher, useChangeLanguage } from '@/components/language-switcher';
import { useSignOut } from '@/components/auth/use-sign-out';
import { loginHref } from '@/shared/lib/return-to';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { displayName } from '@/shared/lib/user';
import { useStudentProfile } from '@/api/profile';

/** Avatar menu when signed in (desktop); Log in / Register otherwise. */
export function AccountControls() {
  const t = useTranslations('nav');
  const { status } = useAuth();
  const pathname = usePathname();

  if (status === 'restoring') {
    return <Skeleton className="size-11 rounded-full" />;
  }

  if (status === 'anonymous') {
    const onAuthPage = pathname === '/login' || pathname === '/register';
    return (
      // Phones show Register here; Log in is in the bottom bar.
      <div className="flex items-center gap-1 md:gap-2">
        <LanguageSwitcher variant="toggle" />
        <Button asChild variant="ghost" className="hidden md:inline-flex">
          <Link href={onAuthPage ? '/login' : loginHref(pathname)}>{t('logIn')}</Link>
        </Button>
        {pathname === '/register' ? null : (
          <Button asChild className="px-3 text-sm md:px-4">
            <Link href="/register">
              {/* Phones get a shorter word so the header row fits. */}
              <span className="md:hidden">{t('registerShort')}</span>
              <span className="hidden md:inline">{t('register')}</span>
            </Link>
          </Button>
        )}
      </div>
    );
  }

  return <AccountMenu />;
}

const LINKS = [
  { href: '/orders', label: 'orders', icon: Receipt },
  { href: '/profile', label: 'profile', icon: UserRound },
] as const;

const ABOUT_LINKS = [
  { href: '/about', label: 'about' },
  { href: `mailto:${brand.supportEmail}`, label: 'contact' },
  { href: '/privacy', label: 'privacy' },
  { href: '/terms', label: 'terms' },
] as const;
const aboutLink = 'min-h-9 whitespace-nowrap px-1.5 text-xs text-text-muted md:min-h-8 md:text-xs';

/**
 * The signed-in account menu. `top` opens from the photo in the top bar;
 * `side` from the name row at the foot of the side menu, without the pages,
 * language and feedback the side menu already lists.
 */
export function AccountMenu({ variant = 'top' }: { variant?: 'top' | 'side' }) {
  const t = useTranslations('nav');
  const tf = useTranslations('footer');
  const { user } = useAuth();
  const pathname = usePathname();
  const signOut = useSignOut();
  const language = useChangeLanguage();
  // The query profile settings updates, so a new photo shows here at once.
  const profile = useStudentProfile();
  // Outside the menu: the menu's content unmounts as it closes.
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const side = variant === 'side';
  const name = displayName(user);
  const contact = user?.phone ?? user?.email ?? null;
  return (
    <>
      <DropdownMenu>
        {side ? (
          <DropdownMenuTrigger
            aria-label={t('account')}
            className="flex min-h-11 w-full items-center gap-[7px] rounded-inner pr-3 pl-[7px] text-left transition-colors hover:bg-surface-muted data-[state=open]:bg-surface-muted"
          >
            <TutorAvatar name={name} photoUrl={profile.data?.photoUrl ?? null} size="menu" />
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{name}</span>
            <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
          </DropdownMenuTrigger>
        ) : (
          <DropdownMenuTrigger
            aria-label={t('account')}
            className="inline-flex shrink-0 rounded-full"
          >
            <TutorAvatar name={name} photoUrl={profile.data?.photoUrl ?? null} size="sm" />
          </DropdownMenuTrigger>
        )}
        <DropdownMenuContent
          side={side ? 'top' : 'bottom'}
          align={side ? 'start' : 'end'}
          className={cn('p-1.5', side ? 'w-(--radix-dropdown-menu-trigger-width)' : 'w-64')}
          onCloseAutoFocus={(event) => {
            // Let the feedback dialog keep focus instead of the avatar button.
            if (feedbackOpen) event.preventDefault();
          }}
        >
          <DropdownMenuLabel className="flex items-center gap-3 px-2.5 pt-2 pb-3">
            {side ? null : (
              <TutorAvatar name={name} photoUrl={profile.data?.photoUrl ?? null} size="xsm" />
            )}
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate font-semibold text-text">{name ?? t('account')}</span>
              {contact ? <span className="truncate text-xs text-text-muted">{contact}</span> : null}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="mx-1 mt-0" />
          {(side ? [] : LINKS).map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <DropdownMenuItem key={href} asChild>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(active && 'font-semibold')}
                >
                  <Icon aria-hidden="true" />
                  {t(label)}
                </Link>
              </DropdownMenuItem>
            );
          })}
          {side ? null : (
            <>
              <DropdownMenuItem
                onSelect={() => {
                  language.change(language.next);
                }}
              >
                <Languages aria-hidden="true" />
                <span lang={language.next}>{language.nextLabel}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="mx-1" />
              <DropdownMenuItem
                onSelect={() => {
                  setFeedbackOpen(true);
                }}
              >
                <MessageSquare aria-hidden="true" />
                {t('feedback')}
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem onSelect={() => void signOut()}>
            <LogOut aria-hidden="true" />
            {t('logOut')}
          </DropdownMenuItem>
          <DropdownMenuSeparator className="mx-1" />
          {/* Students have no page footer: its links are here. */}
          <div className="grid grid-cols-[auto_auto] justify-between px-1">
            {ABOUT_LINKS.map(({ href, label }) => (
              <DropdownMenuItem key={href} asChild className={aboutLink}>
                {href.startsWith('mailto:') ? (
                  <a href={href}>{tf(label)}</a>
                ) : (
                  <Link href={href}>{tf(label)}</Link>
                )}
              </DropdownMenuItem>
            ))}
          </div>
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
