/**
 * A short message for the page that opens next. Logging in or out loads a new
 * page, so a toast shown before it would be lost.
 */
const KEY = 'elearner.next_message';

export interface NextPageMessage {
  kind: 'success' | 'error';
  text: string;
}

export function leaveMessage(message: NextPageMessage): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(message));
  } catch {
    // Storage is blocked: the message is only a courtesy.
  }
}

/** The message left for this page, once. */
export function takeMessage(): NextPageMessage | null {
  try {
    const saved = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return saved ? (JSON.parse(saved) as NextPageMessage) : null;
  } catch {
    return null;
  }
}
