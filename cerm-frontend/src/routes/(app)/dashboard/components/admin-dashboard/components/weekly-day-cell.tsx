import { component$ } from "@builder.io/qwik";
import type { QRL } from "@builder.io/qwik";
import type { Job, WeeklyJob } from "~/hooks/job-handling";
import type { Team } from "~/hooks/teams-handling";
import { JobEntryPill } from "~/components/ui/job-entry-pill";

interface WeeklyDayCellProps {
  dayDate: Date;
  isToday: boolean;
  isSelected: boolean;
  jobs: WeeklyJob[];
  teamsMap: Map<number, Team>;
  onSelect$: QRL<() => void>;
}

export const WeeklyDayCell = component$(
  ({
    dayDate,
    isToday,
    isSelected,
    jobs,
    teamsMap,
    onSelect$,
  }: WeeklyDayCellProps) => {
    const dayName = dayDate.toLocaleString("en-US", { weekday: "short" }).toUpperCase();
    const dayNum = dayDate.getDate();

    return (
      <div
        onClick$={onSelect$}
        class="flex flex-col items-center min-w-0 cursor-pointer select-none group"
      >
        <span class="text-[10px] sm:text-xs md:text-sm font-bold text-slate-400 mb-2 sm:mb-3 tracking-wider truncate">
          {dayName}
        </span>

        <div
          class={[
            "w-9 h-9 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center font-bold text-xs sm:text-lg md:text-xl transition-all shrink-0 mb-2 sm:mb-3",
            isToday && isSelected
              ? "bg-green-600 text-white border-4 border-white ring-4 ring-green-500 scale-105"
              : isToday
                ? "bg-green-600 text-white border-2 border-emerald-600 ring-4 ring-green-500/20"
                : isSelected
                  ? "bg-slate-100 text-slate-900 border-2 border-emerald-500 ring-4 ring-emerald-500/30"
                  : "bg-slate-100 text-slate-700 border border-slate-200 hover:border-slate-300",
          ]}
        >
          {dayNum}
        </div>

        {/* Team color-coded job name cells */}
        <div class="w-full flex flex-col gap-1 mt-1">
          {jobs.length > 0 ? (
            jobs.map((job) => (
              <JobEntryPill
                key={job.id}
                job={{ ...(job as unknown as Job), draft: false }}
                teamsMap={teamsMap}
                compact
              />
            ))
          ) : (
            <span class="text-xs font-bold text-slate-300 text-center">-</span>
          )}
        </div>
      </div>
    );
  }
);