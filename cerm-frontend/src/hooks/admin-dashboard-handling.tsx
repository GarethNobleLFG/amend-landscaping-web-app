import { routeLoader$, type RequestEventLoader } from "@builder.io/qwik-city";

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

function requireAuthToken(ev: RequestEventLoader): string {
  const token = ev.cookie.get("cerm_token")?.value;
  if (!token) {
    throw ev.redirect(302, "/");
  }
  return token;
}

function buildTeamQuery(url: URL): string {
  const teamId = url.searchParams.get("team_id")?.trim();
  return teamId ? `?team_id=${encodeURIComponent(teamId)}` : "";
}

function normalizeTeamCount(item: unknown): TeamJobCount {
  const row = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
  return {
    team_id: typeof row.team_id === "number" ? row.team_id : null,
    team_name: typeof row.team_name === "string" && row.team_name ? row.team_name : "Unassigned",
    team_color: typeof row.team_color === "string" && row.team_color ? row.team_color : "#475569",
    count: Number(row.count ?? 0),
  };
}

function normalizeTeamHours(item: unknown): TeamHoursWorked {
  const row = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
  return {
    team_id: typeof row.team_id === "number" ? row.team_id : null,
    team_name: typeof row.team_name === "string" && row.team_name ? row.team_name : "Unassigned",
    team_color: typeof row.team_color === "string" && row.team_color ? row.team_color : "#475569",
    hours: Number(row.hours ?? 0),
    job_count: Number(row.job_count ?? 0),
  };
}

async function fetchDashboardJson<T>(
  path: string,
  token: string,
  url: URL,
  fallback: T
): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${path}${buildTeamQuery(url)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 404) {
      return fallback;
    }

    if (!res.ok) {
      throw new Error(`Request to ${path} failed with status ${res.status}`);
    }

    const json = await res.json();
    return (json?.data ?? json) as T;
  } catch (err) {
    console.error(`Error fetching ${path}:`, err);
    return fallback;
  }
}

export const useAdminDashboardSummary = routeLoader$<WeeklyJobStatusSummary>(
  async (ev) => {
    const token = requireAuthToken(ev);
    const raw = await fetchDashboardJson<Record<string, unknown> | null>(
      "/api/jobs/admin/dashboard/summary",
      token,
      ev.url,
      null
    );

    if (!raw) {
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
  }
);

export const useAdminDashboardHours = routeLoader$<TeamHoursWorked[]>(
  async (ev) => {
    const token = requireAuthToken(ev);
    const raw = await fetchDashboardJson<unknown>(
      "/api/jobs/admin/dashboard/hours",
      token,
      ev.url,
      []
    );

    return Array.isArray(raw) ? raw.map(normalizeTeamHours) : [];
  }
);