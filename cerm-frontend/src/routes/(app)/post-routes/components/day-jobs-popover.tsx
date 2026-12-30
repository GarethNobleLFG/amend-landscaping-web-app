import { component$, type PropFunction } from "@builder.io/qwik";
import type { Job } from "~/hooks/job-handling";
import type { Team } from "~/hooks/teams-handling";
import { IconX, IconPlus } from "../../../../components/ui/icons";

interface DayJobsPopoverProps {
  dateKey: string; // YYYY-MM-DD
  jobs: Job[];
  teamsMap: Map<number, Team>;
  onClose$: PropFunction<() => void>;
  onSelectJob$: PropFunction<(job: Job) => void>;
  onCreateJob$: PropFunction<(dateKey: string) => void>;
}

export const DayJobsPopover = component$<DayJobsPopoverProps>(({
  dateKey,
  jobs,
  teamsMap,
  onClose$,
  onSelectJob$,
  onCreateJob$,
}) => {
  const formattedDate = new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const draftCount = jobs.filter((j) => Boolean(j.draft)).length;

  return (
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
      {/* Container with pointer-events enabled for the card itself */}
      <div class="bg-white rounded-3xl max-w-sm w-full p-5 border border-slate-200 relative max-h-[80vh] overflow-y-auto pointer-events-auto shadow-2xl">
        <button
          onClick$={onClose$}
          class="absolute top-4 right-4 p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-slate-100 transition-all cursor-pointer"
          title="Close"
        >
          <IconX class="w-5 h-5" />
        </button>

        {/* Header */}
        <div class="mb-4 pr-6">
          <h4 class="text-xs font-bold uppercase tracking-wider text-gray-400">{formattedDate}</h4>
          <div class="flex items-center gap-2 mt-0.5 flex-wrap">
            <p class="text-base font-extrabold text-gray-900">
              {jobs.length} {jobs.length === 1 ? "Job Scheduled" : "Jobs Scheduled"}
            </p>
            {draftCount > 0 && (
              <span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                {draftCount} draft
              </span>
            )}
          </div>
        </div>

        {/* Jobs List */}
        <div class="space-y-2 mb-4 max-h-56 overflow-y-auto pr-1">
          {jobs.length > 0 ? (
            jobs.map((job) => {
              const customerName = job.name?.trim() || `Job #${job.id}`;
              const serviceType = job.services_requested;
              const hasValidService = typeof serviceType === "string" && serviceType.trim().length > 0;
              const assignedTeamIDs = Array.isArray(job.team_ids) ? job.team_ids : [];
              const teamColors = assignedTeamIDs.map(
                (teamId) => teamsMap.get(teamId)?.team_color || "#3B82F6"
              );
              const isCompleted = Boolean(job.end_time);
              const isDraft = Boolean(job.draft);

              return (
                <div
                  key={job.id}
                  onClick$={() => {
                    onClose$();
                    onSelectJob$(job);
                  }}
                  class={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-3 ${
                    isCompleted
                      ? "bg-slate-100/60 border-slate-200/80 opacity-75"
                      : isDraft
                        ? "bg-amber-50/70 hover:bg-amber-50 border-dashed border-amber-300"
                        : "bg-slate-50 hover:bg-slate-100/80 border-slate-200/60"
                  }`}
                >
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div
                      class={`flex items-center gap-1 flex-shrink-0 ${isCompleted ? "opacity-50" : ""}`}
                    >
                      {teamColors.length > 0 ? (
                        teamColors.map((color, idx) => (
                          <div
                            key={`${job.id}-team-${assignedTeamIDs[idx] ?? idx}`}
                            class="w-3.5 h-3.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: color }}
                          />
                        ))
                      ) : (
                        <div class="w-3.5 h-3.5 rounded-full flex-shrink-0 bg-slate-300" />
                      )}
                    </div>
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5">
                        <span
                          class={`text-xs font-bold truncate block ${
                            isCompleted
                              ? "line-through text-gray-400"
                              : isDraft
                                ? "text-amber-950"
                                : "text-gray-900"
                          }`}
                        >
                          {customerName}
                        </span>
                        {isCompleted && (
                          <span class="px-1.5 py-0.2 text-[9px] font-bold uppercase rounded bg-emerald-100 text-emerald-800 tracking-wider flex-shrink-0">
                            Done
                          </span>
                        )}
                        {!isCompleted && isDraft && (
                          <span class="px-1.5 py-0.5 text-[9px] font-extrabold uppercase rounded bg-amber-200/90 text-amber-900 tracking-wider flex-shrink-0">
                            Draft
                          </span>
                        )}
                      </div>
                      {hasValidService && (
                        <p
                          class={`text-[11px] truncate ${
                            isCompleted
                              ? "line-through text-gray-400"
                              : isDraft
                                ? "text-amber-800/80"
                                : "text-gray-500"
                          }`}
                        >
                          {serviceType}
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    class={`text-xs font-semibold flex-shrink-0 ${
                      isCompleted
                        ? "text-gray-500 hover:text-gray-700"
                        : isDraft
                          ? "text-amber-700"
                          : "text-green-600"
                    }`}
                  >
                    View
                  </span>
                </div>
              );
            })
          ) : (
            <div class="text-center py-6 text-gray-400 text-xs italic">
              No jobs scheduled for this date.
            </div>
          )}
        </div>

        {/* Action Footer */}
        <button
          type="button"
          onClick$={() => {
            onClose$();
            onCreateJob$(dateKey);
          }}
          class="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <IconPlus class="w-4 h-4" />
          <span>Add Job to this Day</span>
        </button>
      </div>
    </div>
  );
});