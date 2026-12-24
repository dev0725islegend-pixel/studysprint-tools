import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  padded?: boolean;
  as?: 'div' | 'section' | 'article';
}

export function Card({ children, className = '', padded = true, as: Tag = 'div' }: CardProps) {
  return <Tag className={`card ${padded ? 'card-pad' : ''} ${className}`}>{children}</Tag>;
}

interface CardHeadingProps {
  title: string;
  description?: string;
  eyebrow?: string;
  action?: ReactNode;
  className?: string;
}

export function CardHeading({ title, description, eyebrow, action, className = '' }: CardHeadingProps) {
  return (
    <div className={`mb-5 flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
