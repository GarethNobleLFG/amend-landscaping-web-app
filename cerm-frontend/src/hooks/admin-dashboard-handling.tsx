import { routeLoader$ } from "@builder.io/qwik-city";

const API_BASE = import.meta.env.PUBLIC_CERM_API_URL ?? "http://cerm-api:8080";

export interface TeamJobCount {
  team_id: number | null;
  team_name: string;
  team_color: string;
  count: number;
}

export interface WeeklyJobStatusSummary {
  completed_total: number;
  remaining_total: number;
  completed_by_team: TeamJobCount[];
  remaining_by_team: TeamJobCount[];
}

export interface TeamHoursWorked {
  team_id: number | null;
  team_name: string;
  team_color: string;
  hours: number;
  job_count: number;
}

const EMPTY_SUMMARY: WeeklyJobStatusSummary = {
  completed_total: 0,
  remaining_total: 0,
  completed_by_team: [],
  remaining_by_team: [],
};

function normalizeTeamCount(raw: unknown): TeamJobCount {
  const row = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    team_id: typeof row.team_id === "number" ? row.team_id : null,
    team_name: typeof row.team_name === "string" && row.team_name ? row.team_name : "Unassigned",
    team_color: typeof row.team_color === "string" && row.team_color ? row.team_color : "#475569",
    count: Number(row.count ?? 0),
  };
}

function normalizeTeamHours(raw: unknown): TeamHoursWorked {
  const row = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    team_id: typeof row.team_id === "number" ? row.team_id : null,
    team_name: typeof row.team_name === "string" && row.team_name ? row.team_name : "Unassigned",
    team_color: typeof row.team_color === "string" && row.team_color ? row.team_color : "#475569",
    hours: Number(row.hours ?? 0),
    job_count: Number(row.job_count ?? 0),
  };
}

export const useAdminDashboardSummary = routeLoader$<WeeklyJobStatusSummary>(
  async ({ cookie, redirect }) => {
    const token = cookie.get("cerm_token");

    if (!token) {
      throw redirect(302, "/");
    }

    try {
      const res = await fetch(`${API_BASE}/api/jobs/admin/dashboard/summary`, {
        headers: { Authorization: `Bearer ${token.value}` },
      });

      if (res.status === 404) {
        return EMPTY_SUMMARY;
      }

      if (!res.ok) throw new Error("Failed to fetch admin dashboard summary");

      const json = await res.json();
      const raw = (json.data ?? json) as Record<string, unknown> | null;
      if (!raw || typeof raw !== "object") {
        return EMPTY_SUMMARY;
      }

      return {
        completed_total: Number(raw.completed_total ?? 0),
        remaining_total: Number(raw.remaining_total ?? 0),
        completed_by_team: Array.isArray(raw.completed_by_team)
          ? raw.completed_by_team.map(normalizeTeamCount)
          : [],
        remaining_by_team: Array.isArray(raw.remaining_by_team)
          ? raw.remaining_by_team.map(normalizeTeamCount)
          : [],
      };
    } catch (err) {
      console.error("Error fetching admin dashboard summary:", err);
      return EMPTY_SUMMARY;
    }
  }
);

export const useAdminDashboardHours = routeLoader$<TeamHoursWorked[]>(
  async ({ cookie, redirect }) => {
    const token = cookie.get("cerm_token");

    if (!token) {
      throw redirect(302, "/");
    }

    try {
      const res = await fetch(`${API_BASE}/api/jobs/admin/dashboard/hours`, {
        headers: { Authorization: `Bearer ${token.value}` },
      });

      if (res.status === 404) {
        return [];
      }

      if (!res.ok) throw new Error("Failed to fetch admin dashboard hours");

      const json = await res.json();
      const rows = json.data ?? json;
      return Array.isArray(rows) ? rows.map(normalizeTeamHours) : [];
    } catch (err) {
      console.error("Error fetching admin dashboard hours:", err);
      return [];
    }
  }
);

export const useAdminDashboardApprovedActiveProfilesCount = routeLoader$<number>(
  async ({ cookie, redirect }) => {
    const token = cookie.get("cerm_token");

    if (!token) {
      throw redirect(302, "/");
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/jobs/admin/dashboard/approved-active-profiles-count`,
        {
          headers: { Authorization: `Bearer ${token.value}` },
        }
      );

      if (res.status === 404) {
        return 0;
      }

      if (!res.ok) throw new Error("Failed to fetch approved active profiles count");

      const json = await res.json();
      const raw = json.data ?? json;
      const count =
        raw && typeof raw === "object" && "count" in raw
          ? Number((raw as { count?: unknown }).count ?? 0)
          : Number(raw ?? 0);

      return Number.isFinite(count) ? count : 0;
    } catch (err) {
      console.error("Error fetching approved active profiles count:", err);
      return 0;
    }
  }
);

export const useAdminDashboardWeeklyPayouts = routeLoader$<number>(
  async ({ cookie, redirect }) => {
    const token = cookie.get("cerm_token");

    if (!token) {
      throw redirect(302, "/");
    }

    try {
      const res = await fetch(`${API_BASE}/api/jobs/admin/dashboard/weekly-payout-sum`, {
        headers: { Authorization: `Bearer ${token.value}` },
      });

      if (res.status === 404) {
        return 0;
      }

      if (!res.ok) throw new Error("Failed to fetch weekly payouts");

      const json = await res.json();
      const raw = json.data ?? json;
      const total = Number(raw ?? 0);
      return Number.isFinite(total) ? total : 0;
    } catch (err) {
      console.error("Error fetching weekly payouts:", err);
      return 0;
    }
  }
);