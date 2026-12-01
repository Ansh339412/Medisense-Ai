import React from 'react';

export type BadgeVariant =
  | 'emergency'
  | 'urgent'
  | 'routine'
  | 'self-care'
  | 'synthetic'
  | 'neutral';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  emergency: 'bg-red-50 text-red-900 border-red-300',
  urgent: 'bg-amber-50 text-amber-900 border-amber-300',
  routine: 'bg-teal-50 text-teal-900 border-teal-300',
  'self-care': 'bg-slate-100 text-slate-800 border-slate-300',
  synthetic: 'bg-slate-900 text-teal-200 border-slate-800',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-semibold border tracking-wide ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
