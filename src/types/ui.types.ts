import type { ReactNode, RefObject } from 'react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

export type DialogVariant = 'danger' | 'warning' | 'info' | 'primary';

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children?: ReactNode;
  className?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '3xl';
  compact?: boolean;
  flushBody?: boolean;
  closeDisabled?: boolean;
  initialFocus?: RefObject<HTMLElement | null>;
  labelledBy?: string;
  describedBy?: string;
}

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: DialogVariant;
  isLoading?: boolean;
}

export type AlertType = 'success' | 'error' | 'warning' | 'info';
export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline' | 'outlinePrimary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';
