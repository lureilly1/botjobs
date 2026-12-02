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
