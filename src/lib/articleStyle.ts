import type { Article } from '../types/content';

export function getArticleBadgeClasses(article: Article): string {
  if (article === 'der') {
    return 'bg-[var(--der-bg)] text-[var(--der-text)] border-[var(--der-border)]';
  }
  if (article === 'die') {
    return 'bg-[var(--die-bg)] text-[var(--die-text)] border-[var(--die-border)]';
  }
  if (article === 'das') {
    return 'bg-[var(--das-bg)] text-[var(--das-text)] border-[var(--das-border)]';
  }
  return 'bg-[var(--app-surface-alt)] text-[var(--app-text-muted)] border-[var(--app-border)]';
}
