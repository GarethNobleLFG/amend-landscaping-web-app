import { component$, useSignal, type PropFunction } from "@builder.io/qwik";
import type { Job } from "~/hooks/job-handling";
import type { JobProfile } from "~/hooks/job-profile-handling";
import { IconX } from "~/components/ui/icons";
import { parseServices } from "~/utils/service-utils";
import { ServicesList } from "~/components/ui/services-list";

interface JobHistoryModalProps {
  profile: JobProfile;
  history: Job[];
  isLoading?: boolean;
  errorMessage?: string | null;
  onClose$: PropFunction<() => void>;
}

const formatBadgeDate = (rawDate?: string | null) => {
  if (!rawDate) return "UNSPECIFIED DATE";
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate).toUpperCase();
  return parsed.toLocaleDateString().toUpperCase();
};

const getStatusBadge = (job: Job) => {
  if (job.draft) {
    const dateLabel = formatBadgeDate(job.scheduled_day || job.start_time || job.end_time);
    return {
      text: `DRAFT EXISTING FOR ${dateLabel}`,
      className: "bg-amber-100 text-amber-800 border-amber-300",
    };
  }
  if (job.end_time) {
    const dateLabel = formatBadgeDate(job.scheduled_day);
    return {
      text: `SERVICED ON ${dateLabel}`,
      className: "bg-emerald-100 text-emerald-800 border-emerald-300",
    };
  }
  const dateLabel = formatBadgeDate(job.scheduled_day || job.start_time);
  return {
    text: `SCHEDULED FOR ${dateLabel}`,
    className: "bg-slate-100 text-slate-700 border-slate-300",
  };
};

export const JobHistoryModal = component$<JobHistoryModalProps>(({
  profile,
  history,
  isLoading = false,
  errorMessage,
  onClose$,
}) => {
  const titleName = profile.name?.trim() || `Profile #${profile.id}`;
  const brokenUrls = useSignal<Record<string, boolean>>({});

  return (
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div class="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick$={onClose$}
          class="absolute top-3.5 right-3.5 p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-slate-100 transition-all cursor-pointer"
          title="Close Modal"
        >
          <IconX class="w-5 h-5" />
        </button>

        {/* Header */}
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100 pr-8">
          <div>
            <span class="text-xs font-bold uppercase tracking-wider text-gray-400">
              Job History
            </span>
            <h3 class="text-2xl font-extrabold text-gray-900 mt-0.5 break-words">
              {titleName}
            </h3>
          </div>
        </div>

        {/* History Entries */}
        <div class="space-y-5 mb-6">
          {errorMessage && (
            <div class="p-4 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          {isLoading ? (
            <div class="bg-slate-50 p-6 rounded-2xl border border-slate-200/60 text-center text-sm text-gray-500">
              Loading job history...
            </div>
          ) : history.length === 0 ? (
            <div class="bg-slate-50 p-6 rounded-2xl border border-slate-200/60 text-center text-sm text-gray-400 italic">
              No job history records found for this profile.
            </div>
          ) : (
            history.map((job) => {
              const status = getStatusBadge(job);
              const resolvedServices = parseServices(job.services_requested);
              const validImages = (job.completion_images ?? []).filter(
                (url) => Boolean(url?.trim()) && !brokenUrls.value[url]
              );
              const hasJobNotes = Boolean(job.notes?.trim());
              const hasCompletionNotes = Boolean(job.completed_notes?.trim());

              return (
                <div
                  key={job.id}
                  class="bg-slate-50 p-5 rounded-2xl border border-slate-200/60 space-y-4"
                >
                  <div class="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-slate-200/60">
                    <span
                      class={`inline-flex items-center px-3 py-1 text-xs font-bold uppercase tracking-wide rounded-full border ${status.className}`}
                    >
                      {status.text}
                    </span>
                    <span class="text-xs font-semibold text-gray-500">
                      {job.scheduled_day
                        ? new Date(job.scheduled_day).toLocaleDateString()
                        : "N/A"}
                    </span>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-4 rounded-2xl border border-slate-200/60 text-sm">
                    <div>
                      <span class="block text-xs font-semibold text-gray-500 mb-0.5">
                        Start Time
                      </span>
                      <span class="text-gray-900 font-medium">
                        {job.start_time
                          ? new Date(job.start_time).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "N/A"}
                      </span>
                    </div>
                    <div>
                      <span class="block text-xs font-semibold text-gray-500 mb-0.5">
                        End Time
                      </span>
                      <span class="text-gray-900 font-medium">
                        {job.end_time
                          ? new Date(job.end_time).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "N/A"}
                      </span>
                    </div>
                    <div>
                      <span class="block text-xs font-semibold text-gray-500 mb-0.5">
                        Payout
                      </span>
                      <span class="text-gray-900 font-medium">
                        {job.job_payout != null
                          ? `$${Number(job.job_payout).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}`
                          : "N/A"}
                      </span>
                    </div>
                  </div>

                  <ServicesList services={resolvedServices} title="Services" />

                  <div class="flex flex-col gap-4">
                    <div class="flex flex-col gap-2">
                      <h4 class="text-xs font-bold uppercase tracking-wider text-gray-400">
                        Job Notes
                      </h4>
                      <div class="bg-white p-4 rounded-2xl border border-slate-200/60">
                        {hasJobNotes ? (
                          <p class="text-sm text-gray-700 whitespace-pre-wrap break-words">
                            {job.notes}
                          </p>
                        ) : (
                          <p class="text-sm text-gray-400 italic whitespace-pre-wrap break-words">
                            No job notes.
                          </p>
                        )}
                      </div>
                    </div>

                    {hasCompletionNotes && (
                      <div class="flex flex-col gap-2">
                        <h4 class="text-xs font-bold uppercase tracking-wider text-gray-400">
                          Completion Notes
                        </h4>
                        <div class="bg-white p-4 rounded-2xl border border-slate-200/60">
                          <p class="text-sm text-gray-700 whitespace-pre-wrap break-words">
                            {job.completed_notes}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {validImages.length > 0 && (
                    <div class="flex flex-col gap-2">
                      <h4 class="text-xs font-bold uppercase tracking-wider text-gray-400">
                        Completion Images
                      </h4>
                      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {validImages.map((url, idx) => (
                          <a
                            key={url}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="block overflow-hidden rounded-2xl border border-slate-200 bg-white h-28 group"
                          >
                            <img
                              src={url}
                              alt={`Job ${job.id} photo ${idx + 1}`}
                              loading="lazy"
                              decoding="async"
                              onError$={() => {
                                brokenUrls.value = { ...brokenUrls.value, [url]: true };
                              }}
                              class="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Close Button */}
        <div class="flex justify-end">
          <button
            type="button"
            onClick$={onClose$}
            class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-gray-700 text-sm font-semibold rounded-xl transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
});