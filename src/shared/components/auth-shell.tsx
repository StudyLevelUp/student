import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

const WING =
  'M38 33C40 20 48 9 59 4c1 0 1.6.6 1.3 1.6C59 10 56 14 52.5 16.5 55.5 16 58 16.3 59.6 17c.9.4.8 1.6 0 2C57 21 54 23 50.6 24.5c2.2.2 4 .9 5.3 2 .7.6.4 1.7-.5 1.9C50 30 44 32.5 38 33Z';

const OPTIONS = ['1.5 N', '5 N', '6 N', '9 N'] as const;
const CORRECT = 2;

/**
 * The sapphire side of the log in / register / password pages (desktop only):
 * the promise, three facts, and a past-paper question as it looks in a lesson.
 * Decorative apart from the facts.
 */
function BrandPanel() {
  const t = useTranslations();
  return (
    <aside
      aria-label={t('auth.panel.label')}
      className="relative isolate hidden overflow-hidden rounded-[20px] bg-[linear-gradient(160deg,#1c3aa9_0%,#162f8c_60%,#11266f_100%)] p-10 text-on-primary lg:flex lg:flex-col lg:justify-between xl:p-12"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 600 700"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 -z-10 size-full"
      >
        <path
          d="M-20 640C160 470 360 410 640 430"
          stroke="#FFFFFF"
          strokeOpacity=".09"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M-20 700C180 520 380 470 640 490"
          stroke="#FFFFFF"
          strokeOpacity=".06"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M-20 760C200 580 400 530 640 550"
          stroke="#C99A2E"
          strokeOpacity=".28"
          strokeWidth="2"
          fill="none"
        />
      </svg>

      <div className="flex flex-col gap-8">
        <svg aria-hidden="true" viewBox="37 3 25 31" className="h-9 w-auto self-start">
          <path d={WING} fill="#C99A2E" />
        </svg>
        <p className="max-w-[16ch] text-4xl leading-[1.12] font-semibold tracking-[-0.03em] text-on-primary">
          {t.rich('landing.hero.title', { em: (chunks) => chunks, wings: (chunks) => chunks })}
        </p>
        <ul className="flex flex-col gap-3.5">
          {(['point1', 'point2', 'point3'] as const).map((key) => (
            <li key={key} className="flex items-start gap-3 text-white/85">
              <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                <Check aria-hidden="true" className="size-3.5 text-white" strokeWidth={3} />
              </span>
              {t(`auth.panel.${key}`)}
            </li>
          ))}
        </ul>
      </div>

      <div
        aria-hidden="true"
        className="mt-10 flex flex-col gap-3 rounded-card bg-surface p-4 text-text shadow-[0_24px_48px_-20px_rgb(0_0_0/0.45)]"
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-accent-dark">
            {t('landing.preview.tag')}
          </span>
          <span className="text-text-muted" data-numeric>
            {t('landing.preview.appears')}
          </span>
        </div>
        <p className="text-sm leading-relaxed">{t('landing.how.demo.question')}</p>
        <div className="grid grid-cols-4 gap-1.5 text-[13px]" data-numeric>
          {OPTIONS.map((option, index) => (
            <span
              key={option}
              className={
                index === CORRECT
                  ? 'flex items-center justify-between rounded-[6px] border border-primary bg-primary-soft px-2 py-1.5 font-semibold'
                  : 'rounded-[6px] border border-border px-2 py-1.5'
              }
            >
              {option}
              {index === CORRECT ? (
                <Check className="size-3.5 text-primary" strokeWidth={3} />
              ) : null}
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
}

/**
 * Log in / register / password pages: the form on the left, the sapphire
 * brand panel on the right (desktop). Phones get the form alone.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    // The page meets the footer without the gap other pages keep above it.
    <div className="-mb-16 bg-surface">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-10 md:px-6 md:py-14 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-10">
        <div className="flex flex-col justify-center">
          <div className="mx-auto flex w-full max-w-[25rem] flex-col gap-7">
            <div className="flex flex-col gap-2">
              <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.025em] md:text-[2rem]">
                {title}
              </h1>
              {subtitle ? <p className="text-text-muted">{subtitle}</p> : null}
            </div>
            {children}
            {footer ? (
              <div className="border-t border-border pt-6 text-center text-text-muted">
                {footer}
              </div>
            ) : null}
          </div>
        </div>
        <BrandPanel />
      </div>
    </div>
  );
}
