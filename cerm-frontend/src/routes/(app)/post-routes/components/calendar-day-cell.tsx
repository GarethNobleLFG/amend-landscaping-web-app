import { component$, useSignal, $ } from "@builder.io/qwik";
import type { Job } from "~/hooks/job-handling";
import type { Team } from "~/hooks/teams-handling";
import { JobEntryPill } from "~/components/ui/job-entry-pill";
import { ViewModal } from "./view-modal";
import { DayJobsPopover } from "./day-jobs-popover";

interface CalendarDayCellProps {
  dayNumber: number;
  dayOfWeek: number;
  dateKey: string; // e.g., "2026-10-29"
  isToday: boolean;
  jobs: Job[];
  teamsMap: Map<number, Team>;
  deleteAction: any;
  updateAction?: any;
  updateCompletionAction?: any;
  unDraftAction?: any;
  onEditJob$: (job: Job) => void;
  onCreateJob$: (dateKey: string) => void;
  gridColumnStart?: number;
}

export const CalendarDayCell = component$<CalendarDayCellProps>(
  ({
    dayNumber,
    dateKey,
    isToday,
    jobs,
    teamsMap,
    deleteAction,
    updateAction,
    updateCompletionAction,
    unDraftAction,
    onEditJob$,
    onCreateJob$,
    gridColumnStart,
  }) => {
    const selectedJobForView = useSignal<Job | null>(null);
    const isPopoverOpen = useSignal(false);
    const style = gridColumnStart ? { gridColumnStart } : undefined;
    const totalJobsCount = jobs.length;

    // Group jobs by team ID for mobile counts (includes drafts)
    const teamCounts = (() => {
      const countsMap = new Map<number | string, { count: number; color: string }>();
      for (const job of jobs) {
        const teamKey = job.team_id ?? "unassigned";
        const team = job.team_id ? teamsMap.get(job.team_id) : null;
        const color = team?.team_color || "#6B7280"; // Default gray for unassigned

        if (!countsMap.has(teamKey)) {
          countsMap.set(teamKey, { count: 0, color });
        }
        countsMap.get(teamKey)!.count += 1;
      }
      return Array.from(countsMap.values());
    })();

    const handleJobPillClick$ = $((_event: MouseEvent, clickedJob: Job) => {
      selectedJobForView.value = clickedJob;
    });

    return (
      <>
        {/* ================= MOBILE VIEW (Visible on max-sm, hidden on sm+) ================= */}
        <div style={style} class="sm:hidden">
          <div
            onClick$={() => {
              if (jobs.length > 0) {
                isPopoverOpen.value = true;
              } else {
                onCreateJob$(dateKey);
              }
            }}
            class="min-h-[75px] p-2 bg-white rounded-xl border border-gray-200/70 shadow-2xs transition flex flex-col items-center justify-center gap-1.5 cursor-pointer active:bg-slate-50"
          >
            {/* Centered day number */}
            <span
              class={`text-xs font-bold inline-flex items-center justify-center w-6 h-6 rounded-full leading-none ${
                isToday ? "bg-emerald-600 text-white shadow-xs" : "text-gray-700 bg-slate-100"
              }`}
            >
              {dayNumber}
            </span>

            {/* Team counts */}
            {totalJobsCount > 0 ? (
              <div class="flex items-center justify-center gap-1 flex-wrap">
                {teamCounts.map((tc, idx) => (
                  <span
                    key={idx}
                    class="text-[10px] font-bold px-1.5 py-0.5 rounded-md text-white min-w-[18px] text-center leading-none shadow-2xs"
                    style={{ backgroundColor: tc.color }}
                  >
                    {tc.count}
                  </span>
                ))}
              </div>
            ) : (
              <div class="h-3" />
            )}
          </div>

          {/* Centered Popover Card */}
          {isPopoverOpen.value && (
            <DayJobsPopover
              dateKey={dateKey}
              jobs={jobs}
              teamsMap={teamsMap}
              onClose$={() => (isPopoverOpen.value = false)}
              onSelectJob$={(job) => {
                selectedJobForView.value = job;
              }}
              onCreateJob$={(dateKey) => onCreateJob$(dateKey)}
            />
          )}
        </div>

        {/* ================= DESKTOP VIEW (Hidden on max-sm, visible on sm+) ================= */}
        <div
          style={style}
          onClick$={() => onCreateJob$(dateKey)}
          class="hidden sm:flex min-h-[140px] lg:min-h-[170px] p-3 bg-white rounded-lg border border-gray-100 transition flex-col cursor-pointer hover:border-green-300 hover:shadow-xs"
        >
          <div class="flex items-center justify-between mb-1.5">
            <span
              class={`text-xs font-semibold inline-flex items-center justify-center w-6 h-6 rounded-full ${
                isToday ? "bg-emerald-600 text-white" : "text-gray-700"
              }`}
            >
              {dayNumber}
            </span>
            {totalJobsCount > 0 && (
              <span class="text-xs font-medium text-gray-400">
                {totalJobsCount} {totalJobsCount === 1 ? "job" : "jobs"}
              </span>
            )}
          </div>

          <div class="space-y-1 overflow-y-auto max-h-[120px] flex-1">
            {jobs.map((job) => (
              <JobEntryPill
                key={job.id}
                job={job}
                teamsMap={teamsMap}
                showService
                onClick$={handleJobPillClick$}
              />
            ))}
          </div>
        </div>

        {/* View Modal for Desktop Job Chips or Popover Selection */}
        {selectedJobForView.value && (
          <ViewModal
            job={selectedJobForView.value}
            teamsMap={teamsMap}
            deleteAction={deleteAction}
            updateAction={updateAction}
            updateCompletionAction={updateCompletionAction}
            unDraftAction={unDraftAction}
            onClose$={() => (selectedJobForView.value = null)}
            onEdit$={(job) => onEditJob$(job)}
          />
        )}
      </>
    );
  }
);