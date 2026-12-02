import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Lower-case a title for use mid-sentence, keeping acronyms: "AI SDR", "CRM hygiene". */
export function midSentence(title: string): string {
  return title
    .split(' ')
    .map((w) => (/^[A-Z0-9&]{2,}$/.test(w) ? w : w.toLowerCase()))
    .join(' ');
}

/** "2 December 2026" from a YYYY-MM-DD string, read as UTC so the day never shifts. */
export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
