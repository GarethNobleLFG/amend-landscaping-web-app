import { routeLoader$ } from "@builder.io/qwik-city";

const API_BASE = import.meta.env.PUBLIC_CERM_API_URL ?? "http://cerm-api:8080";

export interface UserWeeklyJobCounts {
  team_id: number | null;
  completed: number;
  remaining: number;
}

export interface UserWeeklyHoursWorked {
  team_id: number | null;
  hours_worked: number;
}

const EMPTY_WEEKLY_JOB_COUNTS: UserWeeklyJobCounts = {
  team_id: null,
  completed: 0,
  remaining: 0,
};

const EMPTY_WEEKLY_HOURS_WORKED: UserWeeklyHoursWorked = {
  team_id: null,
  hours_worked: 0,
};

function parseNullableNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function normalizeWeeklyJobCounts(raw: unknown): UserWeeklyJobCounts {
  const row = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  return {
    team_id: parseNullableNumber(row.team_id),
    completed: parseNullableNumber(row.completed) ?? 0,
    remaining: parseNullableNumber(row.remaining) ?? 0,
  };
}

function normalizeWeeklyHoursWorked(raw: unknown): UserWeeklyHoursWorked {
  const row = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  return {
    team_id: parseNullableNumber(row.team_id),
    hours_worked: parseNullableNumber(row.hours_worked) ?? 0,
  };
}

export const useUserDashboardWeeklyCounts = routeLoader$<UserWeeklyJobCounts>(
  async ({ cookie, redirect }) => {
    const token = cookie.get("cerm_token");

    if (!token) {
      throw redirect(302, "/");
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/jobs/user/dashboard/completed-and-remaining-job-counts`,
        {
          headers: { Authorization: `Bearer ${token.value}` },
        }
      );

      if (res.status === 404) {
        return EMPTY_WEEKLY_JOB_COUNTS;
      }

      if (!res.ok) {
        throw new Error("Failed to fetch user weekly job counts");
      }

      const json = await res.json();
      return normalizeWeeklyJobCounts(json.data ?? json);
    } catch (err) {
      console.error("Error fetching user weekly job counts:", err);
      return EMPTY_WEEKLY_JOB_COUNTS;
    }
  }
);

export const useUserDashboardWeeklyHours = routeLoader$<UserWeeklyHoursWorked>(
  async ({ cookie, redirect }) => {
    const token = cookie.get("cerm_token");

    if (!token) {
      throw redirect(302, "/");
    }

    try {
      const res = await fetch(`${API_BASE}/api/jobs/user/dashboard/hours`, {
        headers: { Authorization: `Bearer ${token.value}` },
      });

      if (res.status === 404) {
        return EMPTY_WEEKLY_HOURS_WORKED;
      }

      if (!res.ok) {
        throw new Error("Failed to fetch user weekly hours worked");
      }

      const json = await res.json();
      return normalizeWeeklyHoursWorked(json.data ?? json);
    } catch (err) {
      console.error("Error fetching user weekly hours worked:", err);
      return EMPTY_WEEKLY_HOURS_WORKED;
    }
  }
);