import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'danger';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-teal-700 hover:bg-teal-800 text-white border-transparent',
  secondary: 'bg-white hover:bg-slate-50 text-slate-900 border-slate-300',
  subtle: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-transparent',
  danger: 'bg-red-700 hover:bg-red-800 text-white border-transparent',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const sizeClass = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm';
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-md border font-semibold transition-colors disabled:opacity-50 cursor-pointer ${sizeClass} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
