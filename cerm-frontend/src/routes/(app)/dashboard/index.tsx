import { component$ } from "@builder.io/qwik";
import { useAuthUser } from "~/hooks/user-auth";
import { useCurrentWeekJobs } from "~/hooks/job-handling";
import { useTeams } from "~/hooks/teams-handling";
import {
  useAdminDashboardSummary,
  useAdminDashboardHours,
  useAdminDashboardApprovedActiveProfilesCount,
  useAdminDashboardWeeklyPayouts,
} from "~/hooks/admin-dashboard-handling";
import AdminDashboard from "./components/admin-dashboard";
import UserDashboard from "./components/user-dashboard";

export {
  useCurrentWeekJobs,
  useTeams,
  useAdminDashboardSummary,
  useAdminDashboardHours,
  useAdminDashboardApprovedActiveProfilesCount,
  useAdminDashboardWeeklyPayouts,
};

export default component$(() => {
  const userData = useAuthUser();
  const userRole = userData.value?.role || "EMPLOYEE";

  if (userRole === "ADMIN") {
    return <AdminDashboard />;
  }

  return <UserDashboard />;
});