import clsx from 'clsx';

export function Badge({ children, tone = 'info' }: { children: React.ReactNode; tone?: 'success' | 'warn' | 'danger' | 'info' }) {
  return <span className={clsx('badge', tone)}>{children}</span>;
}
