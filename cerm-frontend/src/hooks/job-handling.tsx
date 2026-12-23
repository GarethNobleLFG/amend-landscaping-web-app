import { globalAction$, routeLoader$, z, zod$ } from "@builder.io/qwik-city";
import { getMonday, formatDateISO } from "~/utils/date-utils";
import { resolveBrowserApiBase } from "~/utils/resolve-browser-api-base";

const API_BASE = import.meta.env.PUBLIC_CERM_API_URL ?? "http://cerm-api:8080";

export type RepeatInterval = "" | "none" | "weekly" | "monthly" | "biweekly";

export interface JobProfile {
  id: number;
  name: string;
  email: string;
  phone_number: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  services_requested: Record<string, boolean> | string;
  scheduled_date: string;
  description?: string | null;
  approved: boolean;
  is_commercial: boolean;
  is_seen: boolean;
  referral_info?: string | null;
  schedule?: string | null;
  admin_notes?: string | null;
  job_payout?: number | null;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: number;
  team_id?: number | null;
  name?: string | null;
  email?: string | null;
  phone_number?: string | null;
  address?: string | null;
  job_payout?: number | null;
  scheduled_day: string;
  start_time?: string | null;
  end_time?: string | null;
  notes?: string | null;
  customer_submitted_notes?: string | null;
  completed_notes?: string | null;
  completion_images?: string[] | null;
  services_requested?: Record<string, boolean> | string | null;
  job_profile_id?: number | null;
  draft: boolean;
}

export interface CompleteTeamJobInput {
  id: number;
  endTime: string;
  completedNotes?: string | null;
  files: File[];
  token?: string | null;
}

export interface CompleteTeamJobResult {
  success: boolean;
  message?: string;
  end_time?: string;
  completion_images: string[];
}

export interface WeeklyJob {
  id: number;
  name: string;
  team_id: number | null;
  scheduled_day: string;
  start_time?: string | null;
  end_time?: string | null;
  completed_notes?: string | null;
  completion_images?: string[];
}

export const useJobs = routeLoader$<Job[]>(async ({ cookie, redirect }) => {
  const token = cookie.get("cerm_token");

  if (!token) {
    throw redirect(302, "/");
  }

  try {
    const res = await fetch(`${API_BASE}/api/jobs/admin`, {
      headers: { Authorization: `Bearer ${token.value}` },
    });

    if (!res.ok) throw new Error("Failed to fetch jobs");

    const json = await res.json();
    const jobs: Job[] = json.data ?? json;
    return jobs ?? [];
  } catch {
    throw redirect(302, "/");
  }
});

export const useJobsByMonth = routeLoader$<Job[]>(async ({ cookie, redirect, url }) => {
  const token = cookie.get("cerm_token");

  if (!token) {
    throw redirect(302, "/");
  }

  const month = url.searchParams.get("month") ?? new Date().getMonth() + 1;
  const year = url.searchParams.get("year") ?? new Date().getFullYear();

  try {
    const res = await fetch(`${API_BASE}/api/jobs/admin/month?month=${month}&year=${year}`, {
      headers: { Authorization: `Bearer ${token.value}` },
    });

    if (res.status === 404) {
      return [];
    }

    if (!res.ok) throw new Error("Failed to fetch jobs by month");

    const json = await res.json();

    const jobs = json.data ?? json;
    if (!Array.isArray(jobs)) {
      return [];
    }

    return jobs;
  } catch (err) {
    console.error("Error fetching monthly jobs:", err);
    return [];
  }
});

export const useJobsByWeekAndTeam = routeLoader$<Job[]>(async ({ cookie, redirect, url }) => {
  const token = cookie.get("cerm_token");

  if (!token) {
    throw redirect(302, "/");
  }

  let start = url.searchParams.get("start");
  let end = url.searchParams.get("end");

  if (!start || !end) {
    const monday = getMonday(new Date());
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    start = formatDateISO(monday);
    end = formatDateISO(sunday);
  }

  try {
    const res = await fetch(`${API_BASE}/api/jobs/team/week?start=${start}&end=${end}`, {
      headers: { Authorization: `Bearer ${token.value}` },
    });

    if (res.status === 404) return [];
    if (!res.ok) throw new Error("Failed to fetch weekly team jobs");

    const json = await res.json();
    const jobs = json.data ?? json;
    return Array.isArray(jobs) ? jobs : [];
  } catch (err) {
    console.error("Error fetching weekly team jobs:", err);
    return [];
  }
});

function normalizeWeeklyJob(raw: unknown): WeeklyJob {
  const row = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  return {
    id: Number(row.id ?? 0),
    name: typeof row.name === "string" ? row.name : "",
    team_id: typeof row.team_id === "number" ? row.team_id : null,
    scheduled_day: typeof row.scheduled_day === "string" ? row.scheduled_day : "",
    start_time: typeof row.start_time === "string" ? row.start_time : null,
    end_time: typeof row.end_time === "string" ? row.end_time : null,
    completed_notes: typeof row.completed_notes === "string" ? row.completed_notes : "",
    completion_images: Array.isArray(row.completion_images)
      ? row.completion_images.filter((url): url is string => typeof url === "string")
      : [],
  };
}

export const useCurrentWeekJobs = routeLoader$<WeeklyJob[]>(async ({ cookie, redirect }) => {
  const token = cookie.get("cerm_token");

  if (!token) {
    throw redirect(302, "/");
  }

  try {
    const res = await fetch(`${API_BASE}/api/jobs/admin/week`, {
      headers: { Authorization: `Bearer ${token.value}` },
    });

    if (res.status === 404) {
      return [];
    }

    if (!res.ok) throw new Error("Failed to fetch current week jobs");

    const json = await res.json();
    const jobs = json.data ?? json;
    return Array.isArray(jobs) ? jobs.map(normalizeWeeklyJob) : [];
  } catch (err) {
    console.error("Error fetching current week jobs:", err);
    return [];
  }
});

export const useJobById = routeLoader$<Job | null>(async ({ cookie, redirect, params }) => {
  const token = cookie.get("cerm_token");

  if (!token) {
    throw redirect(302, "/");
  }

  const id = params.id;
  if (!id) return null;

  try {
    const res = await fetch(`${API_BASE}/api/jobs/admin/${id}`, {
      headers: { Authorization: `Bearer ${token.value}` },
    });

    if (!res.ok) throw new Error("Failed to fetch job by ID");

    const json = await res.json();
    const job: Job = json.data ?? json;
    return job ?? null;
  } catch {
    throw redirect(302, "/");
  }
});

export const useCreateJob = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    try {
      const res = await fetch(`${API_BASE}/api/jobs/admin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        return fail(res.status, { message: json.error ?? json.message ?? "Failed to create job" });
      }

      const ids: number[] = Array.isArray(json.ids)
        ? json.ids
        : typeof json.id === "number"
          ? [json.id]
          : [];

      return {
        success: true,
        id: ids[0] ?? json.id ?? null,
        ids,
        job: json,
      };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    job_profile_id: z.coerce.number().min(1, "Job profile ID is required"),
    team_id: z.coerce.number().optional().nullable(),
    job_payout: z.coerce.number().min(0, "Job payout cannot be negative").optional().nullable(),
    scheduled_day: z.string().min(1, "Scheduled day is required"),
    notes: z.string().optional().nullable(),
    services_requested: z.union([z.record(z.boolean()), z.string()]).optional().nullable(),
    draft: z.coerce.boolean().optional().default(false),
    repeat_interval: z.enum(["", "none", "weekly", "monthly", "biweekly"]).optional().default(""),
    repeat_occurrences: z.coerce.number().int().min(0, "Repeat occurrences cannot be negative").optional().default(0),
  })
);

export const useUpdateJob = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    const { id, ...payload } = data;

    try {
      const res = await fetch(`${API_BASE}/api/jobs/team/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        return fail(res.status, { message: json.error ?? json.message ?? "Failed to update job" });
      }

      return { success: true, job: json };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    id: z.coerce.number(),
    job_profile_id: z.coerce.number().optional().nullable(),
    team_id: z.coerce.number().optional().nullable(),
    name: z.string().optional().nullable(),
    email: z.string().optional().nullable(),
    phone_number: z.string().optional().nullable(),
    address: z.string().optional().nullable(),
    job_payout: z.coerce.number().optional().nullable(),
    scheduled_day: z.string().min(1, "Scheduled day is required"),
    start_time: z.string().optional().nullable(),
    end_time: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    customer_submitted_notes: z.string().optional().nullable(),
    completed_notes: z.string().optional().nullable(),
    services_requested: z.union([z.record(z.boolean()), z.string()]).optional().nullable(),
    draft: z.coerce.boolean().optional().default(false),
  })
);

export const useUpdateCompletionDetails = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    const { id, ...payload } = data;

    try {
      const res = await fetch(`${API_BASE}/api/jobs/admin/${id}/completion-details`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        return fail(res.status, {
          message: json.error ?? json.message ?? "Failed to update completion details",
        });
      }

      return { success: true, data: json };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    id: z.coerce.number(),
    start_time: z.string().optional().nullable(),
    end_time: z.string().optional().nullable(),
    completed_notes: z.string().optional().nullable(),
  })
);

export const useUpdateSchedule = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    const { id, ...payload } = data;

    try {
      const res = await fetch(`${API_BASE}/api/jobs/admin/${id}/edit-scheduled-job`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        return fail(res.status, { message: json.error ?? json.message ?? "Failed to update job schedule" });
      }

      return { success: true, data: json };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    id: z.coerce.number(),
    scheduled_day: z.string().min(1, "Scheduled day is required"),
    notes: z.string().optional().nullable(),
    services_requested: z.union([z.record(z.boolean()), z.string()]).optional().nullable(),
  })
);

export const useSetStartTime = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    const { id, ...payload } = data;

    try {
      const res = await fetch(`${API_BASE}/api/jobs/team/${id}/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        return fail(res.status, { message: json.error ?? json.message ?? "Failed to set job start time" });
      }

      return { success: true, start_time: json.start_time };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    id: z.coerce.number(),
    start_time: z.string().optional().nullable(),
  })
);

export async function completeTeamJobWithImages(
  payload: CompleteTeamJobInput
): Promise<CompleteTeamJobResult> {
  const targetBase = resolveBrowserApiBase(API_BASE);
  const fd = new FormData();
  if (payload.endTime) {
    fd.append("end_time", payload.endTime);
  }
  if (payload.completedNotes) {
    fd.append("completed_notes", payload.completedNotes);
  }
  for (const file of payload.files) {
    fd.append("images", file, file.name);
  }

  const res = await fetch(`${targetBase}/api/jobs/${payload.id}/complete`, {
    method: "POST",
    credentials: "include",
    body: fd,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      success: false,
      message: json.error ?? json.message ?? "Failed to complete job",
      completion_images: [],
    };
  }

  return {
    success: true,
    end_time: json.end_time ?? payload.endTime,
    completion_images: Array.isArray(json.completion_images) ? json.completion_images : [],
  };
}

export const useUnDraftJob = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    const { id, ...payload } = data;

    try {
      const res = await fetch(`${API_BASE}/api/jobs/admin/${id}/un-draft`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        return fail(res.status, { message: json.error ?? json.message ?? "Failed to publish draft job" });
      }

      return { success: true, draft: json.draft ?? false };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    id: z.coerce.number(),
    scheduled_day: z.string().optional().nullable(),
  })
);

export const useDeleteJob = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    try {
      const res = await fetch(`${API_BASE}/api/jobs/admin/${data.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token.value}`,
        },
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        return fail(res.status, { message: json.error ?? json.message ?? "Failed to delete job" });
      }

      return { success: true };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    id: z.coerce.number(),
  })
);