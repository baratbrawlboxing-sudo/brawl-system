import React, { Component, type ReactNode } from 'react';
import { X, AlertTriangle, CheckCircle2, Clock, Ban, ShieldAlert } from 'lucide-react';

export const BrawlLogo: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className="flex items-center gap-2.5 select-none">
    <svg width="34" height="32" viewBox="0 0 40 36" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M5 3H25L29 8L25 14L31 20L25 33H3L7 25H20L22 21H9L12 14H20L21 10H3L5 3Z" fill="#8E161C" className="dark:fill-[#C8A24B]" />
      <path d="M12 14H20L18 21H9L12 14Z" fill="#5E0B10" className="dark:fill-[#9A7A2E]" />
    </svg>
    {!compact && (
      <div className="leading-none">
        <div className="font-display italic font-extrabold text-[22px] tracking-tight text-[var(--text-primary)] leading-[0.9]">
          BRAWL
        </div>
        <div className="font-display italic font-bold text-[10px] tracking-[0.14em] text-[var(--text-secondary)] mt-0.5">
          BOXING CAMP
        </div>
      </div>
    )}
  </div>
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[34px]',
    md: 'px-4 py-2 text-sm min-h-[40px]',
  };
  const variants = {
    primary:
      'bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]',
    secondary:
      'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)]',
    danger: 'bg-red-700 text-white hover:bg-red-800',
    ghost: 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]',
  };
  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
};

export const StatusLabel: React.FC<{ value: string }> = ({ value }) => {
  const v = value.toLowerCase();
  let tone = 'text-[var(--text-secondary)]';
  let Icon = Clock;

  if (
    ['confirmed', 'approved', 'completed', 'ready', 'passed', 'cleared', 'paid', 'signed', 'verified', 'active', 'resolved', 'in-kind fulfilled', 'excellent'].includes(v)
  ) {
    tone = 'text-emerald-700 dark:text-emerald-400';
    Icon = CheckCircle2;
  } else if (
    ['preparation', 'under review', 'pending', 'pending verification', 'conditional', 'in progress', 'negotiation', 'submitted', 'partial', 'standby', 'expiring soon', 'monitoring', 'good', 'needs repair'].includes(v)
  ) {
    tone = 'text-amber-700 dark:text-amber-400';
    Icon = Clock;
  } else if (
    ['rejected', 'cancelled', 'expired', 'failed', 'not cleared', 'damaged', 'withdrawn', 'critical', 'high', 'delayed', 'declined', 'unpaid'].includes(v)
  ) {
    tone = 'text-red-700 dark:text-red-400';
    Icon = Ban;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${tone}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{value}</span>
    </span>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
    <div>
      <h1 className="font-display font-extrabold text-3xl sm:text-[34px] tracking-tight text-[var(--text-primary)] leading-none">
        {title}
      </h1>
      {subtitle && <p className="text-sm text-[var(--text-muted)] mt-1.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const KpiCard: React.FC<{
  icon: React.ReactNode;
  value: string | number;
  label: string;
  meta?: string;
  onClick?: () => void;
}> = ({ icon, value, label, meta, onClick }) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group relative overflow-hidden bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-5 text-left transition-transform duration-150 ${
        onClick ? 'hover:-translate-y-0.5 cursor-pointer' : ''
      }`}
    >
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display font-extrabold text-3xl text-[var(--text-primary)] leading-none tabular-nums">
            {value}
          </div>
          <div className="text-xs font-medium text-[var(--text-secondary)] mt-1 truncate">{label}</div>
        </div>
        {meta && (
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
            {meta}
          </div>
        )}
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-[3px] flex">
        <div className="w-1/2 bg-[var(--accent-primary)]" />
        <div className="w-1/2 bg-transparent group-hover:bg-[var(--accent-primary)]/40 transition-colors" />
      </div>
    </Tag>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  wide?: boolean;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, wide, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="font-display font-bold text-2xl text-[var(--text-primary)] leading-tight">{title}</h2>
            {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Delete Record', onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <div className="flex items-start gap-3 text-sm text-[var(--text-secondary)]">
        <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <p>{message}</p>
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-10 flex flex-col items-center text-center">
    <div className="w-12 h-12 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center mb-4">
      {icon}
    </div>
    <h3 className="font-display font-bold text-xl text-[var(--text-primary)]">{title}</h3>
    <p className="text-sm text-[var(--text-muted)] max-w-md mt-1.5">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const RestrictedBanner: React.FC<{ moduleName: string; allowedRoles: string }> = ({
  moduleName,
  allowedRoles,
}) => (
  <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-10 flex flex-col items-center text-center max-w-xl mx-auto mt-10">
    <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400 flex items-center justify-center mb-4">
      <ShieldAlert className="w-6 h-6" />
    </div>
    <h2 className="font-display font-bold text-2xl text-[var(--text-primary)]">Restricted Access</h2>
    <p className="text-sm text-[var(--text-secondary)] mt-2">
      <strong>{moduleName}</strong> contains confidential operational records and is restricted to authorized personnel only ({allowedRoles}).
    </p>
  </div>
);

export const Field: React.FC<{
  label: string;
  required?: boolean;
  children: React.ReactNode;
}> = ({ label, required, children }) => (
  <label className="block">
    <span className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
      {label} {required && <span className="text-red-600">*</span>}
    </span>
    {children}
  </label>
);

export const inputCls =
  'w-full px-3 py-2 text-sm bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)] focus:border-transparent placeholder:text-[var(--text-muted)]';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--surface-canvas)] p-6">
          <div className="max-w-lg w-full bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-8 text-center">
            <AlertTriangle className="w-8 h-8 text-red-600 mx-auto mb-3" />
            <h2 className="font-display font-bold text-2xl text-[var(--text-primary)]">Display Error</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-2 break-words">{this.state.message}</p>
            <div className="mt-5">
              <Button onClick={() => window.location.reload()}>Reload Dashboard</Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
