import readingTimeLib from 'reading-time';

/**
 * Wrapper simple : renvoie une chaîne courte type "6 min de lecture".
 * On centralise ici pour ne pas dupliquer la locale.
 */
export function readingTime(body: string): string {
  const stats = readingTimeLib(body ?? '');
  const minutes = Math.max(1, Math.round(stats.minutes));
  return `${minutes} min de lecture`;
}
