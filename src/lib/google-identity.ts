/**
 * Google Identity Services: Google's own button, which gives the page an ID
 * token the API checks. https://developers.google.com/identity/gsi/web
 */
interface GoogleId {
  initialize(options: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleId } };
  }
}

const SCRIPT = 'https://accounts.google.com/gsi/client';
/** Google picks the button's language when its script loads, so one per language. */
const loading = new Map<string, Promise<GoogleId>>();
let onCredential: ((credential: string) => void) | null = null;

/** Loads the script and introduces the app to it. */
function load(clientId: string, locale: string): Promise<GoogleId> {
  const started = loading.get(locale);
  if (started) return started;
  const next = new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${SCRIPT}?hl=${encodeURIComponent(locale)}`;
    script.async = true;
    script.onload = () => {
      const id = window.google?.accounts?.id;
      if (!id) {
        reject(new Error('Google Identity Services did not start'));
        return;
      }
      id.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          if (credential) onCredential?.(credential);
        },
      });
      resolve(id);
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('Google Identity Services did not load'));
    };
    document.head.append(script);
  }).catch((error: unknown) => {
    // The next page may try again.
    loading.delete(locale);
    throw error;
  });
  loading.set(locale, next);
  return next;
}

/** Google's button is between 200 and 400 pixels wide. */
export function buttonWidth(available: number): number {
  return Math.round(Math.min(Math.max(available, 200), 400));
}

/** Draws the button into `parent`; returns a clean-up. */
export function showGoogleButton(
  parent: HTMLElement,
  options: {
    clientId: string;
    locale: string;
    onCredential: (credential: string) => void;
    onUnavailable: () => void;
  },
): () => void {
  let active = true;
  let resized: ResizeObserver | null = null;
  onCredential = options.onCredential;
  load(options.clientId, options.locale).then(
    (id) => {
      if (!active) return;
      let drawn = 0;
      const draw = () => {
        const width = buttonWidth(parent.clientWidth);
        if (width === drawn) return;
        drawn = width;
        parent.replaceChildren();
        id.renderButton(parent, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: 'continue_with',
          logo_alignment: 'center',
          width,
          locale: options.locale,
        });
      };
      draw();
      resized = new ResizeObserver(draw);
      resized.observe(parent);
    },
    () => {
      if (active) options.onUnavailable();
    },
  );
  return () => {
    active = false;
    resized?.disconnect();
    if (onCredential === options.onCredential) onCredential = null;
  };
}
