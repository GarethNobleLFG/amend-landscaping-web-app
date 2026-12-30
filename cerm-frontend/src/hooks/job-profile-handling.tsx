import { globalAction$, routeLoader$, z, zod$, server$ } from "@builder.io/qwik-city";

const API_BASE = import.meta.env.PUBLIC_CERM_API_URL ?? "http://cerm-api:8080";

const DEFAULT_SORT_BY: SortBy = "last_serviced";

type SortBy = "name" | "last_serviced";
type SortOrder = "asc" | "desc";

export interface JobProfile {
  id: number;
  name: string;
  email: string;
  phone_number: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  services_requested: Record<string, any>;
  scheduled_date?: string | null;
  description?: string | null;
  approved: boolean;
  active: boolean;
  is_commercial: boolean;
  is_seen: boolean;
  referral_info?: string | null;
  schedule?: string | null;
  admin_notes?: string | null;
  job_payout?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ApprovedJobProfileItem {
  profile: JobProfile;
  days_since_last_job: number | null;
  has_no_jobs: boolean;
}

export interface PaginatedApprovedJobProfilesResponse {
  items: ApprovedJobProfileItem[];
  total_count: number;
  limit: number;
  offset: number;
}

export type ProfileCategory = "residential" | "commercial";

export interface PaginatedJobProfilesResponse {
  items: JobProfile[];
  total_count: number;
  limit: number;
  offset: number;
}

export interface JobProfileHistoryEntry {
  id: number;
  job_profile_id: number;
  [key: string]: any;
}

function parseSortParams(query: URLSearchParams): { sortBy: SortBy; sortOrder: SortOrder } {
  const rawBy = query.get("sort_by")?.trim().toLowerCase();
  const sortBy: SortBy = rawBy === "name" || rawBy === "last_serviced" ? rawBy : DEFAULT_SORT_BY;

  const rawOrder = query.get("sort_order")?.trim().toLowerCase();
  const fallbackOrder: SortOrder = sortBy === "name" ? "asc" : "desc";
  const sortOrder: SortOrder =
    rawOrder === "asc" || rawOrder === "desc" ? rawOrder : fallbackOrder;

  return { sortBy, sortOrder };
}

export const useApprovedProfiles = routeLoader$(async ({ cookie, query, redirect }) => {
  const token = cookie.get("cerm_token");
  if (!token) {
    throw redirect(302, "/");
  }

  const { sortBy, sortOrder } = parseSortParams(query);
  const url = new URL(`${API_BASE}/api/job-profiles/approved`);

  for (const [key, value] of [
    ["limit", query.get("limit")],
    ["offset", query.get("offset")],
    ["sort_by", sortBy],
    ["sort_order", sortOrder],
  ] as const) {
    if (value !== null) url.searchParams.set(key, value);
  }

  try {
    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token.value}` },
    });

    if (!res.ok) {
      throw new Error("Failed to fetch approved profiles");
    }

    const data: PaginatedApprovedJobProfilesResponse = await res.json();

    return {
      items: data.items ?? [],
      totalCount: data.total_count ?? 0,
      limit: data.limit ?? 20,
      offset: data.offset ?? 0,
      sortBy,
      sortOrder,
    };
  } catch {
    throw redirect(302, "/");
  }
});

export const useUnapprovedProfiles = routeLoader$<JobProfile[]>(async ({ cookie, redirect }) => {
  const token = cookie.get("cerm_token");

  if (!token) {
    throw redirect(302, "/");
  }

  try {
    const res = await fetch(`${API_BASE}/api/job-profiles/unapproved`, {
      headers: { Authorization: `Bearer ${token.value}` },
    });

    // TODO: This is not the best practice approach to handling an issue like this. Flagging this for now until
    // I can figure out how to handle it cleanly within the current codebase.
    if (res.status === 401 || res.status === 403) {
      return [];
    }

    if (!res.ok) throw new Error("Failed to fetch unapproved profiles");

    const profiles: JobProfile[] = await res.json();
    return profiles ?? [];
  } catch {
    throw redirect(302, "/");
  }
});

export const useCreateJobProfile = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    const payload = {
      ...data,
      active: Boolean(data.active),
    };

    try {
      const res = await fetch(`${API_BASE}/api/job-profiles`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        return fail(res.status, { message: json.error ?? "Failed to create profile" });
      }

      return { success: true, profile: json };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    name: z.string().min(1, "Name is required"),
    email: z.union([z.string().email("Invalid email address"), z.literal("")]).optional(),
    phone_number: z.string().optional(),
    address: z.string().min(1, "Address is required"),
    city: z.string().min(1, "City is required"),
    state: z.string().min(1, "State is required"),
    zip: z.string().min(1, "Zip is required"),
    active: z.boolean().optional(),
    approved: z.boolean().optional(),
    is_commercial: z.boolean().optional(),
    services_requested: z.any().optional(),
    referral_info: z.string().optional(),
    description: z.string().optional(),
    admin_notes: z.string().optional(),
    job_payout: z.coerce.number().optional(),
    schedule: z.string().optional(),
  })
);

export const useCreateCopyJobProfile = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    const payload = {
      ...data,
      email: data.email ?? "",
      phone_number: data.phone_number ?? "",
      active: Boolean(data.active),
    };

    try {
      const res = await fetch(`${API_BASE}/api/job-profiles/copy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        return fail(res.status, { message: json.error ?? "Failed to copy profile" });
      }

      return { success: true, profile: json };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    name: z.string().min(1, "Name is required"),
    email: z.union([z.string().email("Invalid email address"), z.literal("")]).optional(),
    phone_number: z.string().optional(),
    address: z.string().min(1, "Address is required"),
    city: z.string().min(1, "City is required"),
    state: z.string().min(1, "State is required"),
    zip: z.string().min(1, "Zip is required"),
    active: z.boolean().optional(),
    approved: z.boolean().optional(),
    is_commercial: z.boolean().optional(),
    services_requested: z.any().optional(),
    referral_info: z.string().optional(),
    description: z.string().optional(),
    admin_notes: z.string().optional(),
    job_payout: z.coerce.number().optional(),
    schedule: z.string().optional(),
  })
);

export const useIntakeApprovalUpdate = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    const { id, custom_message, ...payload } = data;

    try {
      const res = await fetch(`${API_BASE}/api/job-profiles/${id}/intake-approval`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify({
          ...payload,
          ...(custom_message !== undefined ? { custom_message } : {}),
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        return fail(res.status, { message: json.error ?? "Failed to update profile" });
      }

      return { success: true, profile: json };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    id: z.coerce.number(),
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Valid email is required").optional(),
    address: z.string().min(1, "Address is required"),
    city: z.string().min(1, "City is required"),
    state: z.string().min(1, "State is required"),
    zip: z.string().min(1, "Zip is required"),
    schedule: z.string().optional().nullable(),
    job_payout: z.coerce.number().optional().nullable(),
    services_requested: z.any().optional(),
    admin_notes: z.string().optional().nullable(),
    custom_message: z.string().optional().nullable(),
  })
);

export const useUpdateInProfileManagement = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    const { id, ...payload } = data;

    try {
      const res = await fetch(`${API_BASE}/api/job-profiles/${id}/profile-management`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        return fail(res.status, { message: json.error ?? "Failed to update profile" });
      }

      return { success: true, profile: json };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    id: z.coerce.number(),
    name: z.string().min(1, "Name is required"),
    phone_number: z.string().min(1, "Phone number is required"),
    email: z.string().email("Invalid email address"),
    address: z.string().min(1, "Address is required"),
    city: z.string().min(1, "City is required"),
    state: z.string().min(1, "State is required"),
    zip: z.string().min(1, "Zip is required"),
    schedule: z.string().optional().nullable(),
    job_payout: z.coerce.number().optional().nullable(),
    services_requested: z.any().optional(),
    admin_notes: z.string().optional().nullable(),
    is_commercial: z.boolean().optional(),
    active: z.boolean().optional(),
  })
);

export const searchApprovedProfiles = server$(
  async function (params: {
    q: string;
    type: ProfileCategory;
    limit?: number;
    offset?: number;
    token?: string;
  }): Promise<PaginatedApprovedJobProfilesResponse> {
    const trimmedQuery = params.q.trim();
    const limit = params.limit ?? 20;
    const offset = params.offset ?? 0;

    if (!trimmedQuery) {
      return {
        items: [],
        total_count: 0,
        limit,
        offset,
      };
    }

    const url = new URL(`${API_BASE}/api/job-profiles/approved/search/with-latest-job`);
    url.searchParams.set("q", trimmedQuery);
    url.searchParams.set("type", params.type);
    url.searchParams.set("limit", String(limit));
    url.searchParams.set("offset", String(offset));

    const token = params.token ?? this.cookie.get("cerm_token")?.value;
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(url.toString(), { headers });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error ?? "Failed to search approved profiles");
    }

    const data: PaginatedApprovedJobProfilesResponse = await res.json();

    return {
      items: data.items ?? [],
      total_count: data.total_count ?? 0,
      limit: data.limit ?? limit,
      offset: data.offset ?? offset,
    };
  }
);

export const searchApprovedProfilesByName = server$(
  async function (params: {
    q: string;
    limit?: number;
    offset?: number;
    token?: string;
  }): Promise<PaginatedJobProfilesResponse> {
    const trimmedQuery = params.q.trim();
    const limit = params.limit ?? 20;
    const offset = params.offset ?? 0;

    if (!trimmedQuery) {
      return {
        items: [],
        total_count: 0,
        limit,
        offset,
      };
    }

    const url = new URL(`${API_BASE}/api/job-profiles/approved/search`);
    url.searchParams.set("q", trimmedQuery);
    url.searchParams.set("limit", String(limit));
    url.searchParams.set("offset", String(offset));

    const token = params.token ?? this.cookie.get("cerm_token")?.value;
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(url.toString(), { headers });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error ?? "Failed to search approved profiles by name");
    }

    const data: PaginatedJobProfilesResponse = await res.json();

    return {
      items: data.items ?? [],
      total_count: data.total_count ?? 0,
      limit: data.limit ?? limit,
      offset: data.offset ?? offset,
    };
  }
);

export const useGetJobProfileHistory = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    try {
      const res = await fetch(`${API_BASE}/api/job-profiles/${data.id}/history`, {
        headers: {
          Authorization: `Bearer ${token.value}`,
        },
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        return fail(res.status, { message: json.error ?? "Failed to fetch job profile history" });
      }

      const body = await res.json();
      const history: JobProfileHistoryEntry[] = Array.isArray(body)
        ? body
        : (body.items ?? body.history ?? []);

      return { success: true, history };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    id: z.coerce.number().int().positive(),
  })
);

export const useDenyIntakeProfile = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    const { id, custom_message, ...profile } = data;

    try {
      const res = await fetch(`${API_BASE}/api/job-profiles/${id}/deny`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify({
          custom_message: custom_message ?? "",
          profile,
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        return fail(res.status, {
          message: json.error ?? json.message ?? "Failed to deny intake profile",
        });
      }

      return { success: true, message: json.message ?? "Intake profile denied" };
    } catch {
      return fail(500, { message: "Network error. Please try again." });
    }
  },
  zod$({
    id: z.coerce.number(),
    custom_message: z.string().optional().default(""),
    name: z.string().optional().default(""),
    email: z.string().optional().default(""),
    phone_number: z.string().optional().default(""),
    address: z.string().optional().default(""),
    city: z.string().optional().default(""),
    state: z.string().optional().default(""),
    zip: z.string().optional().default(""),
    is_commercial: z.boolean().optional().default(false),
    services_requested: z.union([z.record(z.boolean()), z.string()]).optional().nullable(),
    description: z.string().optional().nullable(),
    admin_notes: z.string().optional().nullable(),
    schedule: z.string().optional().nullable(),
  })
);

export const useDeleteJobProfile = globalAction$(
  async (data, { fail, cookie }) => {
    const token = cookie.get("cerm_token");
    if (!token) return fail(401, { message: "Unauthorized" });

    try {
      const res = await fetch(`${API_BASE}/api/job-profiles/${data.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token.value}`,
        },
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        return fail(res.status, { message: json.error ?? "Failed to delete profile" });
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