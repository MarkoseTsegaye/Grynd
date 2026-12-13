import { create } from 'zustand';
import { generateId } from '../lib/id';

export type ToastTone = 'neutral' | 'error' | 'success';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface Toast {
  id: string;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
}

interface ToastState {
  current: Toast | null;
  /** Returns the toast's id so a caller can dismiss it early. */
  show: (message: string, options?: { tone?: ToastTone; action?: ToastAction }) => string;
  dismiss: (id?: string) => void;
}

/**
 * The app had no way to tell the user that something failed.
 *
 * 31 of 52 catch blocks produced no user-visible feedback, five stores wrote
 * an `error` field no screen read, and with zero `console.*` calls nothing was
 * logged either — so a failed write looked exactly like a successful one.
 *
 * One toast at a time, deliberately: these fire mid-set, and a stack of them
 * over the number pad would be worse than the silence it replaces.
 */
export const useToastStore = create<ToastState>((set, get) => ({
  current: null,

  show: (message, options) => {
    const id = generateId();
    set({ current: { id, message, tone: options?.tone ?? 'neutral', action: options?.action } });
    return id;
  },

  dismiss: (id) => {
    const { current } = get();
    if (!current) return;
    // An id-less dismiss is the user swiping it away; an id-ed one is a timer
    // that must not clear a newer toast that replaced the one it was timing.
    if (id && current.id !== id) return;
    set({ current: null });
  },
}));

/** Imperative entry point for non-React callers (stores, adapters, hooks). */
export function showToast(
  message: string,
  options?: { tone?: ToastTone; action?: ToastAction },
): string {
  return useToastStore.getState().show(message, options);
}
