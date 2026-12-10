import { component$ } from "@builder.io/qwik";
import type { PropFunction } from "@builder.io/qwik";
import type { Team } from "~/hooks/teams-handling";
import { TeamLegend } from "~/components/ui/team-legend";

interface AdminWeeklyHeaderProps {
  startDate: Date;
  endDate: Date;
  teams?: Team[];
  selectedTeamId?: number | null;
  onSelectTeam$?: PropFunction<(teamId: number | null) => void>;
}

export const AdminWeeklyHeader = component$(
  ({
    startDate,
    endDate,
    teams = [],
    selectedTeamId = null,
    onSelectTeam$,
  }: AdminWeeklyHeaderProps) => {
    const startMonthShort = startDate.toLocaleString("en-US", { month: "short" });
    const startDayNum = startDate.getDate();
    const endMonthShort = endDate.toLocaleString("en-US", { month: "short" });
    const endDayNum = endDate.getDate();

    const startMonthLong = startDate.toLocaleString("en-US", { month: "long" });
    const endMonthLong = endDate.toLocaleString("en-US", { month: "long" });

    const mobileLabel =
      startMonthShort === endMonthShort
        ? `${startMonthShort} ${startDayNum} - ${endDayNum}`
        : `${startMonthShort} ${startDayNum} - ${endMonthShort} ${endDayNum}`;

    const desktopLabel =
      startMonthLong === endMonthLong
        ? `Week of ${startMonthLong} ${startDayNum} - ${endDayNum}`
        : `Week of ${startMonthLong} ${startDayNum} - ${endMonthLong} ${endDayNum}`;

    return (
      <div class="flex flex-col gap-3">
        {teams.length > 0 && (
          <div class="flex flex-wrap items-center gap-4">
            {onSelectTeam$ && (
              <div class="relative w-36">
                <select
                  id="admin-team-filter"
                  value={selectedTeamId === null ? "all" : String(selectedTeamId)}
                  onChange$={(e) => {
                    const val = (e.target as HTMLSelectElement).value;
                    onSelectTeam$(val === "all" ? null : Number(val));
                  }}
                  class="w-full appearance-none bg-slate-100 border-0 shadow-none text-gray-800 text-xs font-semibold py-1.5 pl-3 pr-8 rounded-xl hover:bg-slate-200/70 focus:outline-none focus:ring-0 cursor-pointer truncate"
                >
                  <option value="all">All Teams</option>
                  {teams.map((team) => (
                    <option key={team.id} value={String(team.id)}>
                      {team.name}
                    </option>
                  ))}
                </select>
                <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                  <svg
                    class="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
            )}

            <TeamLegend teams={teams} />
          </div>
        )}

        <div class="flex items-center gap-2 sm:gap-3">
          <svg
            class="w-6 h-6 sm:w-7 sm:h-7 text-emerald-600 shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <h1 class="text-lg font-extrabold tracking-tight text-slate-900 leading-tight sm:hidden">
            {mobileLabel}
          </h1>
          <h1 class="hidden sm:block sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight">
            {desktopLabel}
          </h1>
        </div>
      </div>
    );
  }
);