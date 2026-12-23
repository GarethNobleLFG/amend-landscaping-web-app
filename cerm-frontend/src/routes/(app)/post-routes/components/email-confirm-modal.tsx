import { component$, type PropFunction } from "@builder.io/qwik";

export interface EmailConfirmModalProps {
  open: boolean;
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  loading?: boolean;
  onConfirm$: PropFunction<() => void | Promise<void>>;
  onCancel$: PropFunction<() => void>;
}

export const EmailConfirmModal = component$<EmailConfirmModalProps>(
  ({
    open,
    title = "Confirm Action",
    message = "This action will notify the corresponding team by email. Confirm?",
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    variant = "primary",
    loading = false,
    onConfirm$,
    onCancel$,
  }) => {
    if (!open) return null;

    const confirmButtonClass =
      variant === "danger"
        ? "bg-rose-600 hover:bg-rose-700"
        : "bg-green-600 hover:bg-green-700";

    return (
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="email-confirm-modal-title"
        onClick$={(e) => {
          if (e.target === e.currentTarget && !loading) {
            onCancel$();
          }
        }}
      >
        <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
          <h3
            id="email-confirm-modal-title"
            class="text-lg font-bold text-gray-900 mb-2"
          >
            {title}
          </h3>
          <p class="text-sm text-gray-600 mb-6">{message}</p>

          <div class="flex justify-end gap-2">
            <button
              type="button"
              disabled={loading}
              onClick$={onCancel$}
              class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-gray-700 text-sm font-semibold rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick$={onConfirm$}
              class={`px-4 py-2 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors disabled:opacity-50 cursor-pointer ${confirmButtonClass}`}
            >
              {loading ? "Confirming..." : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    );
  }
);