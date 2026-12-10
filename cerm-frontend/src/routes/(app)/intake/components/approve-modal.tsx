import { component$, type Signal, type PropFunction, $, useSignal } from "@builder.io/qwik";
import type { JobProfile } from "../../../../hooks/job-profile-handling";
import { useNotification } from "~/components/ui/notification-toast";
import { IconX } from "../../../../components/ui/icons";
import { parseServices } from "~/utils/service-utils";
import { ServicesChecklist } from "~/components/ui/services-checklist";
import { AutoResizeTextarea } from "~/components/ui/auto-resize-textarea";

export interface ServiceItem {
  id: number;
  name: string;
  description: string;
}

interface ApproveModalProps {
  formData: Signal<Partial<JobProfile>>;
  customMessage?: Signal<string>;
  availableServices?: ServiceItem[];
  onClose$: PropFunction<() => void>;
  onSubmit$: PropFunction<() => any | Promise<any>>;
}

export const ApproveModal = component$<ApproveModalProps>(({
  formData,
  customMessage,
  availableServices = [],
  onClose$,
  onSubmit$,
}) => {
  const isSubmitting = useSignal(false);
  const isSuccess = useSignal(false);
  const step = useSignal<"edit" | "message">("edit");
  const localCustomMessage = useSignal(customMessage?.value || "");

  const serviceKeys = availableServices.map((s) => s.name);

  const initialServices = (() => {
    const parsed = parseServices(formData.value.services_requested);
    const next: Record<string, boolean> = {};
    for (const key of serviceKeys) {
      next[key] = Boolean(parsed[key]);
    }
    for (const [key, val] of Object.entries(parsed)) {
      if (!(key in next)) {
        next[key] = Boolean(val);
      }
    }
    return next;
  })();

  const selectedServices = useSignal<Record<string, boolean>>(initialServices);
  const adminNotesInput = useSignal(formData.value.admin_notes || "");

  const notify = useNotification();

  const syncFormFields = $(() => {
    formData.value = {
      ...formData.value,
      services_requested: selectedServices.value,
      admin_notes: adminNotesInput.value || null,
    };
  });

  const handleSave$ = $(async () => {
    if (isSubmitting.value) return;
    isSubmitting.value = true;

    await syncFormFields();

    if (customMessage) {
      customMessage.value = localCustomMessage.value;
    }

    notify.loading("Sending approval & email...");
    onClose$();

    try {
      const res = await onSubmit$();
      const isOk = res?.status === 200 || res?.value?.success || res === true;

      if (isOk) {
        notify.success("Profile approved and email sent!");
      } else {
        notify.error(res?.value?.message || "Failed to approve profile.");
      }
    } catch (err) {
      console.error(err);
      notify.error("Network error. Please try again.");
    } finally {
      isSubmitting.value = false;
    }
  });

  return (
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div class="bg-white rounded-3xl max-w-xl w-full p-8 shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
        {step.value === "edit" ? (
          <>
            {/* Header */}
            <div class="flex items-center justify-between gap-3 mb-6">
              <div>
                <h3 class="text-2xl font-extrabold text-gray-900">Approve Intake Request</h3>
                <p class="text-xs font-medium text-gray-400 mt-0.5">
                  {formData.value.name || "Unnamed Request"}
                </p>
              </div>

              <button
                type="button"
                onClick$={onClose$}
                disabled={isSubmitting.value}
                class="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-slate-100 transition-all disabled:opacity-50 cursor-pointer"
              >
                <IconX class="w-5 h-5" />
              </button>
            </div>

            <div class="space-y-5 mb-6">
              {/* Name */}
              <div>
                <label class="block text-xs font-semibold text-gray-500 mb-1">Job Profile Name *</label>
                <input
                  type="text"
                  value={formData.value.name || ""}
                  placeholder="Full Name"
                  onInput$={(e) =>
                    (formData.value = { ...formData.value, name: (e.target as HTMLInputElement).value })
                  }
                  class="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-gray-200 text-sm font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              {/* Street Address */}
              <div>
                <label class="block text-xs font-semibold text-gray-500 mb-1">Street Address *</label>
                <input
                  type="text"
                  value={formData.value.address || ""}
                  placeholder="Street address"
                  onInput$={(e) =>
                    (formData.value = { ...formData.value, address: (e.target as HTMLInputElement).value })
                  }
                  class="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              {/* City, State, Zip */}
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-gray-500 mb-1">City *</label>
                  <input
                    type="text"
                    value={formData.value.city || ""}
                    placeholder="City"
                    onInput$={(e) =>
                      (formData.value = { ...formData.value, city: (e.target as HTMLInputElement).value })
                    }
                    class="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-gray-500 mb-1">State *</label>
                  <input
                    type="text"
                    value={formData.value.state || ""}
                    placeholder="State"
                    onInput$={(e) =>
                      (formData.value = { ...formData.value, state: (e.target as HTMLInputElement).value })
                    }
                    class="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-gray-500 mb-1">Zip *</label>
                  <input
                    type="text"
                    value={formData.value.zip || ""}
                    placeholder="Zip"
                    onInput$={(e) =>
                      (formData.value = { ...formData.value, zip: (e.target as HTMLInputElement).value })
                    }
                    class="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              {/* Schedule Frequency & Job Payout */}
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-gray-500 mb-1">
                    Schedule Frequency (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.value.schedule || ""}
                    placeholder="e.g. Bi-Weekly, Monthly"
                    onInput$={(e) =>
                      (formData.value = { ...formData.value, schedule: (e.target as HTMLInputElement).value })
                    }
                    class="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-gray-500 mb-1">
                    Job Payout ($) (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.value.job_payout != null ? formData.value.job_payout : ""}
                    placeholder="0.00"
                    onInput$={(e) => {
                      const val = (e.target as HTMLInputElement).value;
                      formData.value = {
                        ...formData.value,
                        job_payout: val === "" ? undefined : parseFloat(val),
                      };
                    }}
                    class="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              {/* Requested Services Checklist */}
              <ServicesChecklist
                services={selectedServices}
                availableServiceKeys={serviceKeys}
                label="Services Requested"
                titleClass="block text-xs font-semibold text-gray-500 mb-1"
              />

              {/* Scratch Notes on Profile */}
              <AutoResizeTextarea
                id="approve-admin-notes"
                label="Scratch Notes on Profile (Optional)"
                signal={adminNotesInput}
                rows={3}
                minHeight={88}
                placeholder="Add internal notes..."
              />
            </div>

            {/* Step 1 Footer Actions */}
            <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick$={onClose$}
                class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-gray-700 text-sm font-semibold rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick$={async () => {
                  await syncFormFields();
                  step.value = "message";
                }}
                class="h-[42px] px-5 py-2.5 bg-green-600 hover:bg-green-700 active:scale-[0.98] text-white text-sm font-semibold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Next: Custom Email Message</span>
              </button>
            </div>
          </>
        ) : (
          /* Step 2: Custom Message View */
          <>
            <div class="flex items-center justify-between gap-3 mb-6">
              <div>
                <span class="text-xs font-bold uppercase tracking-wider text-green-600">
                  Step 2 of 2
                </span>
                <h3 class="text-2xl font-extrabold text-gray-900 mt-0.5">
                  Add Approval Message
                </h3>
                <p class="text-sm text-gray-500 mt-1">
                  Optional message for{" "}
                  <span class="font-semibold text-gray-800">
                    {formData.value.email || "the customer"}
                  </span>
                  .
                </p>
              </div>

              <button
                type="button"
                onClick$={onClose$}
                disabled={isSubmitting.value}
                class="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-slate-100 transition-all disabled:opacity-50 cursor-pointer"
              >
                <IconX class="w-5 h-5" />
              </button>
            </div>

            <div class="space-y-5 mb-6">
              <AutoResizeTextarea
                id="approve-custom-message"
                label="Custom Message (Optional)"
                signal={localCustomMessage}
                rows={4}
                minHeight={112}
                placeholder="e.g. We are excited to work on your lawn next week! Please make sure gates are unlocked."
              />
            </div>

            {/* Step 2 Footer Actions */}
            <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
              {!isSubmitting.value && !isSuccess.value && (
                <button
                  type="button"
                  onClick$={() => {
                    if (customMessage) customMessage.value = localCustomMessage.value;
                    step.value = "edit";
                  }}
                  class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-gray-700 text-sm font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Back
                </button>
              )}

              <button
                type="button"
                onClick$={handleSave$}
                disabled={isSubmitting.value}
                class="min-w-[130px] h-[42px] px-5 py-2.5 bg-green-600 hover:bg-green-700 active:scale-[0.98] text-white text-sm font-semibold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <span>{isSubmitting.value ? "Sending..." : "Send Approval & Email"}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
});