import { portrait, type Figure } from '@/art/people';

export const Portrait = ({ who, className = 'size-10' }: { who: Figure; className?: string }) => (
  <svg className={`art shrink-0 ${className}`} viewBox="0 0 48 48" aria-hidden="true" dangerouslySetInnerHTML={{ __html: portrait(who) }} />
);
