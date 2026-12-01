import React from 'react';
import { AlertOctagon, AlertTriangle, Info, ShieldCheck } from 'lucide-react';

export type AlertTone = 'info' | 'caution' | 'emergency' | 'neutral';

const TONE_STYLES: Record<
  AlertTone,
  { container: string; iconColor: string; titleColor: string; Icon: typeof Info }
> = {
  info: {
    container: 'bg-teal-50/70 border-teal-200 text-slate-800',
    iconColor: 'text-teal-700',
    titleColor: 'text-teal-950',
    Icon: ShieldCheck,
  },
  caution: {
    container: 'bg-amber-50 border-amber-300 text-amber-950',
    iconColor: 'text-amber-700',
    titleColor: 'text-amber-950',
    Icon: AlertTriangle,
  },
  emergency: {
    container: 'bg-red-50 border-red-300 text-red-950',
    iconColor: 'text-red-700',
    titleColor: 'text-red-950',
    Icon: AlertOctagon,
  },
  neutral: {
    container: 'bg-slate-50 border-slate-200 text-slate-700',
    iconColor: 'text-slate-600',
    titleColor: 'text-slate-900',
    Icon: Info,
  },
};

interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: React.ReactNode;
  role?: 'alert' | 'status' | 'note';
  className?: string;
}

export function Alert({
  tone = 'info',
  title,
  children,
  role = 'note',
  className = '',
}: AlertProps) {
  const { container, iconColor, titleColor, Icon } = TONE_STYLES[tone];
  return (
    <div
      role={role}
      className={`rounded-lg border px-4 py-3.5 flex items-start gap-3 text-sm ${container} ${className}`}
    >
      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
      <div className="space-y-0.5 leading-relaxed">
        {title && <div className={`font-semibold ${titleColor}`}>{title}</div>}
        <div>{children}</div>
      </div>
    </div>
  );
}
