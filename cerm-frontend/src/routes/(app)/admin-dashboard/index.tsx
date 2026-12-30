import { component$, useComputed$, useSignal, $ } from "@builder.io/qwik";
import { useNavigate, useLocation, DocumentHead } from "@builder.io/qwik-city";
import { useCurrentWeekJobs, type WeeklyJob } from "~/hooks/job-handling";
import { useTeams, type Team } from "~/hooks/teams-handling";
import {
  useAdminDashboardSummary,
  useAdminDashboardHours,
  useAdminDashboardApprovedActiveProfilesCount,
  useAdminDashboardWeeklyPayouts,
  type TeamJobCount,
} from "~/hooks/admin-dashboard-handling";
import { getESTDate, getMonday, formatDateISO } from "~/utils/date-utils";
import { AdminWeeklyHeader } from "./components/admin-weekly-header";
import { WeeklyDayCell } from "./components/weekly-day-cell";
import { TeamHoursHistogram, type TeamHoursItem } from "./components/team-hours-histogram";
import { AdminDashboardCard, type TeamBreakdownItem } from "./components/admin-dashboard-card";
import { DashboardCard } from "../../../components/ui/dashboard-card";

export {
  useCurrentWeekJobs,
  useTeams,
  useAdminDashboardSummary,
  useAdminDashboardHours,
  useAdminDashboardApprovedActiveProfilesCount,
  useAdminDashboardWeeklyPayouts,
};

function toBreakdownItem(row: TeamJobCount): TeamBreakdownItem {
  return {
    teamId: row.team_id ?? "unassigned",
    teamName: row.team_name,
    teamColor: row.team_color || "#475569",
    count: row.count,
  };
}

export default component$(() => {
  const nav = useNavigate();
  const loc = useLocation();

  const currentWeekJobs = useCurrentWeekJobs();
  const teamsLoader = useTeams();
  const summaryLoader = useAdminDashboardSummary();
  const hoursLoader = useAdminDashboardHours();
  const approvedActiveProfilesCountLoader = useAdminDashboardApprovedActiveProfilesCount();
  const weeklyPayoutsLoader = useAdminDashboardWeeklyPayouts();

  const selectedTeamId = useComputed$<number | null>(() => {
    const param = loc.url.searchParams.get("team_id");
    if (!param) return null;
    const parsed = Number(param);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  });

  const estToday = getESTDate();
  const todayStr = formatDateISO(estToday);
  const monday = getMonday(estToday);

  const daysOfWeek = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return day;
  });

  const defaultSelected = daysOfWeek.some((d) => formatDateISO(d) === todayStr)
    ? todayStr
    : formatDateISO(monday);

  const selectedDateStr = useSignal<string | null>(defaultSelected);

  const teamsList = useComputed$(() =>
    Array.isArray(teamsLoader.value) ? teamsLoader.value : []
  );

  const teamsMap = useComputed$(() => {
    const map = new Map<number, Team>();
    for (const team of teamsList.value) {
      map.set(team.id, team);
    }
    return map;
  });

  const filteredJobs = useComputed$<WeeklyJob[]>(() => {
    const jobs = Array.isArray(currentWeekJobs.value) ? currentWeekJobs.value : [];
    const teamId = selectedTeamId.value;
    if (teamId === null) return jobs;
    return jobs.filter((job) => Array.isArray(job.team_ids) && job.team_ids.includes(teamId));
  });

  const weeklyJobCounts = useComputed$(() => ({
    completed: summaryLoader.value?.completed_total ?? 0,
    remaining: summaryLoader.value?.remaining_total ?? 0,
  }));

  const teamStatusBreakdowns = useComputed$(() => ({
    completedByTeam: (summaryLoader.value?.completed_by_team ?? []).map(toBreakdownItem),
    remainingByTeam: (summaryLoader.value?.remaining_by_team ?? []).map(toBreakdownItem),
  }));

  const teamHoursData = useComputed$<TeamHoursItem[]>(() => {
    const rows = Array.isArray(hoursLoader.value) ? hoursLoader.value : [];
    return rows.map((row) => ({
      teamId: row.team_id ?? "unassigned",
      teamName: row.team_name,
      teamColor: row.team_color || "#475569",
      hours: row.hours,
      jobCount: row.job_count,
    }));
  });

  const jobsByDate = useComputed$(() => {
    const map = new Map<string, WeeklyJob[]>();
    for (const job of filteredJobs.value) {
      if (!job?.scheduled_day) continue;
      const dateKey = job.scheduled_day.split("T")[0];
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey)!.push(job);
    }
    return map;
  });

  const handleSelectDay$ = $((dateISO: string) => {
    selectedDateStr.value = selectedDateStr.value === dateISO ? null : dateISO;
  });

  const handleSelectTeam$ = $(async (teamId: number | null) => {
    const params = new URLSearchParams(loc.url.searchParams);
    if (teamId === null) {
      params.delete("team_id");
    } else {
      params.set("team_id", String(teamId));
    }
    const qs = params.toString();
    await nav(qs ? `${loc.url.pathname}?${qs}` : loc.url.pathname);
  });

  return (
    <div class="space-y-6">
      <div class="p-6 sm:p-8 bg-white rounded-2xl space-y-6">
        <AdminWeeklyHeader
          startDate={daysOfWeek[0]}
          endDate={daysOfWeek[6]}
          teams={teamsList.value}
          selectedTeamId={selectedTeamId.value}
          onSelectTeam$={handleSelectTeam$}
        />

        <div class="grid grid-cols-7 gap-1 sm:gap-4 pt-2 border-t border-slate-100">
          {daysOfWeek.map((dayDate) => {
            const dateISO = formatDateISO(dayDate);
            const isToday = dateISO === todayStr;
            const isSelected = dateISO === selectedDateStr.value;
            const dayJobs = jobsByDate.value.get(dateISO) ?? [];

            return (
              <WeeklyDayCell
                key={dateISO}
                dayDate={dayDate}
                isToday={isToday}
                isSelected={isSelected}
                jobs={dayJobs}
                teamsMap={teamsMap.value}
                onSelect$={$(() => handleSelectDay$(dateISO))}
              />
            );
          })}
        </div>

        <p class="text-xs text-slate-500 italic">
          Click on completed jobs to view completion details
        </p>
      </div>

      {/* Completed and Remaining Admin Cards with Per-Team Breakdown Tables */}
      <div class="grid grid-cols-2 gap-3 sm:gap-4 items-start">
        <AdminDashboardCard
          name="Completed"
          metricType="count"
          value={weeklyJobCounts.value.completed}
          color="#059669"
          breakdown={teamStatusBreakdowns.value.completedByTeam}
        />
        <AdminDashboardCard
          name="Remaining"
          metricType="count"
          value={weeklyJobCounts.value.remaining}
          color="#0284c7"
          breakdown={teamStatusBreakdowns.value.remainingByTeam}
        />
      </div>

      {/* Histogram of Hours Worked per Team */}
      <TeamHoursHistogram items={teamHoursData.value} />

      {/* Approved Active Profiles & Weekly Payouts */}
      <div class="grid grid-cols-2 gap-3 sm:gap-4 items-stretch">
        <DashboardCard
          title="Estimated Weekly Payout"
          value={weeklyPayoutsLoader.value}
          format="currency"
          color="#059669"
        />
        <DashboardCard
          title="Total Active Clients to Date"
          value={approvedActiveProfilesCountLoader.value}
          format="integer"
        />
      </div>
    </div>
  );
});

export const head: DocumentHead = {
  title: "Admin Dashboard | Amend Portal",
  meta: [
    {
      name: "description",
      content: "Admin Dashboard",
    },
  ],
};