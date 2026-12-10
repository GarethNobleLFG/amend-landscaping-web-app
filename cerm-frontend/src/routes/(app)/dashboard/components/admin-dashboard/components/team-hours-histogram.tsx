import { component$ } from "@builder.io/qwik";
import { hexToRgba } from "~/utils/color-utils";

export interface TeamHoursItem {
  teamId: number | string;
  teamName: string;
  teamColor: string;
  hours: number;
  jobCount: number;
}

export interface TeamHoursHistogramProps {
  items: TeamHoursItem[];
  title?: string;
}

export const TeamHoursHistogram = component$<TeamHoursHistogramProps>(
  ({ items, title = "Hours Worked by Team" }) => {
    const maxHours = Math.max(
      ...items.map((item) => item.hours),
      0.5
    );

    return (
      <div class="bg-white rounded-2xl p-5 sm:p-6 space-y-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-xs font-bold uppercase tracking-wider text-slate-400">
            {title}
          </h2>
          <span class="text-xs font-semibold text-slate-500 tabular-nums">
            Max: {maxHours.toFixed(1)}h
          </span>
        </div>

        {items.length > 0 ? (
          <div class="h-44 sm:h-52 pt-6 pb-1 px-1 flex items-end justify-around gap-2 sm:gap-4 border-b border-slate-100">
            {items.map((item) => {
              const heightPercent = Math.min(
                100,
                Math.max(item.hours > 0 ? 8 : 2, (item.hours / maxHours) * 100)
              );
              const barTrackBg = hexToRgba(item.teamColor, 0.14);

              return (
                <div
                  key={String(item.teamId)}
                  class="flex-1 max-w-[96px] h-full flex flex-col items-center justify-end gap-1.5 min-w-0"
                  title={`${item.teamName}: ${item.hours.toFixed(1)}h across ${item.jobCount} ${item.jobCount === 1 ? "job" : "jobs"}`}
                >
                  <span class="text-[11px] sm:text-xs font-extrabold text-slate-800 tabular-nums shrink-0">
                    {item.hours.toFixed(1)}h
                  </span>

                  <div
                    class="w-full flex-1 flex items-end rounded-t-lg overflow-hidden"
                    style={{ backgroundColor: barTrackBg }}
                  >
                    <div
                      class="w-full rounded-t-lg transition-all duration-300"
                      style={{
                        height: `${heightPercent}%`,
                        backgroundColor: item.teamColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div class="h-36 flex items-center justify-center text-xs font-semibold text-slate-400">
            No team hours logged this week.
          </div>
        )}

        {items.length > 0 && (
          <div class="flex items-start justify-around gap-2 sm:gap-4 pt-1">
            {items.map((item) => (
              <div
                key={`label-${String(item.teamId)}`}
                class="flex-1 max-w-[96px] flex flex-col items-center text-center min-w-0"
              >
                <span class="text-[11px] sm:text-xs font-semibold text-slate-700 truncate w-full">
                  {item.teamName}
                </span>
                <span class="text-[10px] text-slate-400 tabular-nums">
                  {item.jobCount} {item.jobCount === 1 ? "job" : "jobs"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
);