import { component$, useSignal, useTask$, $, type PropFunction } from "@builder.io/qwik";
import { IconX } from "../../../../components/ui/icons";
import { useNotification } from "~/components/ui/notification-toast";

const MAX_COMPLETION_IMAGES = 3;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; 
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

interface CompleteJobModalProps {
  jobTitle: string;
  onClose$: PropFunction<() => void>;
  onConfirm$: PropFunction<(notes: string, files: File[]) => any | Promise<any>>;
}

export const CompleteJobModal = component$<CompleteJobModalProps>(({
  jobTitle,
  onClose$,
  onConfirm$,
}) => {
  const notesSignal = useSignal("");
  const selectedFiles = useSignal<File[]>([]);
  const previewUrls = useSignal<string[]>([]);
  const fileError = useSignal<string | null>(null);
  const isSubmitting = useSignal(false);
  const isSuccess = useSignal(false);

  const notify = useNotification();

  useTask$(({ track, cleanup }) => {
    const files = track(() => selectedFiles.value);
    const urls = files.map((file) => URL.createObjectURL(file));
    previewUrls.value = urls;

    cleanup(() => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    });
  });

  const handleFilesChange$ = $((event: Event) => {
    const input = event.target as HTMLInputElement;
    const incoming = input.files ? Array.from(input.files) : [];
    input.value = "";
    fileError.value = null;

    if (incoming.length === 0) return;

    const current = selectedFiles.value;
    const remainingSlots = MAX_COMPLETION_IMAGES - current.length;

    if (remainingSlots <= 0) {
      fileError.value = `Maximum of ${MAX_COMPLETION_IMAGES} completion images allowed.`;
      return;
    }

    const accepted: File[] = [];
    for (const file of incoming) {
      if (accepted.length >= remainingSlots) {
        fileError.value = `Only ${MAX_COMPLETION_IMAGES} completion images can be attached.`;
        break;
      }
      if (file.type && !ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
        fileError.value = `Unsupported image type for "${file.name}". Use JPEG, PNG, WebP, or HEIC.`;
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        fileError.value = `"${file.name}" exceeds the 10 MB limit.`;
        continue;
      }
      accepted.push(file);
    }

    if (accepted.length > 0) {
      selectedFiles.value = [...current, ...accepted];
    }
  });

  const handleRemoveFile$ = $((index: number) => {
    fileError.value = null;
    selectedFiles.value = selectedFiles.value.filter((_, i) => i !== index);
  });

  const handleSubmit$ = $(async () => {
    if (isSubmitting.value) return;
    isSubmitting.value = true;
    notify.loading("Completing job...");
    onClose$();

    try {
      const res = await onConfirm$(notesSignal.value.trim(), selectedFiles.value);
      const isOk = res?.status === 200 || res?.value?.success || res === true;

      if (isOk) {
        notify.success("Job marked as complete!");
      } else {
        notify.error(res?.value?.message || "Failed to complete job.");
      }
    } catch (err) {
      console.error(err);
      notify.error("Network error. Please try again.");
    } finally {
      isSubmitting.value = false;
    }
  });

  return (
    <div
      class="fixed inset-0 z-50 flex items-start justify-center p-3 pt-[75px] sm:pt-20 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
      onClick$={(e) => {
        if (e.target === e.currentTarget && !isSubmitting.value && !isSuccess.value) {
          onClose$();
        }
      }}
    >
      <div
        class="bg-white rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl border border-slate-100 relative max-h-[85dvh] flex flex-col animate-in fade-in slide-in-from-top-4 duration-200"
        onClick$={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 flex-shrink-0">
          <div>
            <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block">
              Complete Job
            </span>
            <h3 class="text-base font-extrabold text-gray-900 truncate max-w-[260px]">
              {jobTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick$={onClose$}
            disabled={isSubmitting.value || isSuccess.value}
            class="p-1.5 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-slate-100 transition disabled:opacity-50 cursor-pointer"
          >
            <IconX class="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div class="mb-4 flex-1 overflow-y-auto space-y-4">
          {/* Completion Notes */}
          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1.5">
              Completion Notes <span class="text-gray-400 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={3}
              placeholder="Add any notes about work completed, materials used, or client sign-off..."
              value={notesSignal.value}
              disabled={isSubmitting.value || isSuccess.value}
              onInput$={(e) => (notesSignal.value = (e.target as HTMLTextAreaElement).value)}
              class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 text-sm text-gray-800 transition resize-none disabled:opacity-60"
            />
          </div>

          {/* Completion Photos (Up to 3) */}
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-xs font-semibold text-gray-700">
                Completion Photos <span class="text-gray-400 font-normal">(Optional, max 3)</span>
              </label>
              <span class="text-[11px] font-semibold text-slate-500">
                {selectedFiles.value.length}/{MAX_COMPLETION_IMAGES}
              </span>
            </div>

            {selectedFiles.value.length < MAX_COMPLETION_IMAGES && (
              <label class="flex flex-col items-center justify-center px-4 py-3 rounded-xl border border-dashed border-gray-300 bg-slate-50 hover:bg-emerald-50/40 hover:border-emerald-400 transition cursor-pointer">
                <span class="text-xs font-semibold text-emerald-700">
                  Choose photos (up to 10 MB each)
                </span>
                <span class="text-[11px] text-gray-400 mt-0.5">
                  JPEG, PNG, WebP, or HEIC
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                  multiple
                  disabled={isSubmitting.value || isSuccess.value}
                  onChange$={handleFilesChange$}
                  class="sr-only"
                />
              </label>
            )}

            {fileError.value && (
              <p class="mt-1.5 text-xs font-medium text-rose-600">
                {fileError.value}
              </p>
            )}

            {selectedFiles.value.length > 0 && (
              <div class="mt-2.5 grid grid-cols-3 gap-2">
                {selectedFiles.value.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    class="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-square"
                  >
                    {previewUrls.value[idx] && (
                      <img
                        src={previewUrls.value[idx]}
                        alt={file.name}
                        class="w-full h-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick$={() => handleRemoveFile$(idx)}
                      disabled={isSubmitting.value || isSuccess.value}
                      aria-label={`Remove ${file.name}`}
                      class="absolute top-1 right-1 p-1 rounded-full bg-slate-900/75 text-white hover:bg-slate-900 transition cursor-pointer disabled:opacity-50"
                    >
                      <IconX class="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 flex-shrink-0">
          <button
            type="button"
            onClick$={onClose$}
            disabled={isSubmitting.value || isSuccess.value}
            class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-gray-700 text-sm font-semibold rounded-xl transition-all disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick$={handleSubmit$}
            disabled={isSubmitting.value}
            class="min-w-[170px] h-[42px] px-4.5 py-2.5 bg-green-600 hover:bg-green-700 active:scale-[0.98] text-white text-sm font-semibold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <span>{isSubmitting.value ? "Completing..." : "End Job, Mark Complete"}</span>
          </button>
        </div>
      </div>
    </div>
  );
});