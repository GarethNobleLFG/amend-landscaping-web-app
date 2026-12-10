import { component$ } from "@builder.io/qwik";
import { useAuthUser } from "~/hooks/user-auth";
import {
  useUserDashboardWeeklyCounts,
  useUserDashboardWeeklyHours,
} from "~/hooks/user-dashboard-handling";
import { DashboardCard } from "../../../components/ui/dashboard-card";

export {
  useUserDashboardWeeklyCounts,
  useUserDashboardWeeklyHours,
};

const AwaitingTeamAssignment = component$(() => {
  return (
    <div class="p-6 sm:p-8 bg-white rounded-2xl text-center space-y-2">
      <h2 class="text-lg font-extrabold text-slate-900">
        Awaiting Team Assignment
      </h2>
      <p class="text-sm text-slate-600">
        You need to be assigned a team before accessing your dashboard.
      </p>
    </div>
  );
});

export default component$(() => {
  const userData = useAuthUser();
  const teamId = userData.value?.team_id;
  const hasAssignedTeam =
    typeof teamId === "number" && Number.isFinite(teamId) && teamId > 0;

  if (!hasAssignedTeam) {
    return <AwaitingTeamAssignment />;
  }

  const weeklyCountsLoader = useUserDashboardWeeklyCounts();
  const weeklyHoursLoader = useUserDashboardWeeklyHours();

  return (
    <div class="space-y-6">
      <div class="grid grid-cols-2 gap-3 sm:gap-4 items-stretch">
        <DashboardCard
          title="Completed Jobs"
          value={weeklyCountsLoader.value.completed}
          format="integer"
          color="#059669"
        />
        <DashboardCard
          title="Remaining Jobs"
          value={weeklyCountsLoader.value.remaining}
          format="integer"
          color="#0284c7"
        />
      </div>

      <div class="flex justify-center">
        <div class="w-full max-w-sm">
          <DashboardCard
            title="Hours Worked This Week"
            value={weeklyHoursLoader.value.hours_worked}
            format="duration"
            color="#059669"
          />
        </div>
      </div>
    </div>
  );
});