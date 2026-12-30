export type ServiceVisualKey =
  | "leaf_removal"
  | "snow_removal"
  | "lawn_mower"
  | "landscaping"
  | "bush_trimming"
  | "junk_removal"
  | "weed_removal"
  | "seasonal_cleanup"
  | "other";

export interface ServiceVisualMeta {
  key: ServiceVisualKey;
  label: string;
  badgeClass: string;
}

export const SERVICE_FILTER_OPTIONS: readonly ServiceVisualMeta[] = [
  {
    key: "leaf_removal",
    label: "Leaf Removal",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    key: "snow_removal",
    label: "Snow Removal",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    key: "lawn_mower",
    label: "Weekly Mowing",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    key: "landscaping",
    label: "Landscaping",
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
  },
  {
    key: "bush_trimming",
    label: "Bush/Hedging Trimming",
    badgeClass: "bg-lime-50 text-lime-800 border-lime-200",
  },
  {
    key: "junk_removal",
    label: "Junk Removal",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
  },
  {
    key: "weed_removal",
    label: "Weed/Overgrowth Removal",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
  {
    key: "seasonal_cleanup",
    label: "Seasonal Cleanups",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    key: "other",
    label: "Other Service",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
];

const SERVICE_META_MAP: Record<ServiceVisualKey, ServiceVisualMeta> = SERVICE_FILTER_OPTIONS.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<ServiceVisualKey, ServiceVisualMeta>
);

export function resolveServiceVisualKey(serviceType?: string | null): ServiceVisualKey {
  const normalized = (serviceType ?? "").trim().toLowerCase();
  if (!normalized) return "other";

  if (normalized.includes("leaf") || normalized.includes("leaves")) {
    return "leaf_removal";
  }
  if (normalized.includes("snow") || normalized.includes("plow") || normalized.includes("ice")) {
    return "snow_removal";
  }
  if (
    normalized.includes("landscap") ||
    normalized.includes("mulch") ||
    normalized.includes("rock") ||
    normalized.includes("gravel") ||
    normalized.includes("shovel") ||
    normalized.includes("garden") ||
    normalized.includes("bed") ||
    normalized.includes("plant")
  ) {
    return "landscaping";
  }
  if (
    normalized.includes("bush") ||
    normalized.includes("hedg") ||
    normalized.includes("prun")
  ) {
    return "bush_trimming";
  }
  if (normalized.includes("junk") || normalized.includes("haul") || normalized.includes("debris")) {
    return "junk_removal";
  }
  if (
    normalized.includes("weed") ||
    normalized.includes("overgrowth") ||
    normalized.includes("brush")
  ) {
    return "weed_removal";
  }
  if (
    normalized.includes("seasonal") ||
    normalized.includes("cleanup") ||
    normalized.includes("clean-up")
  ) {
    return "seasonal_cleanup";
  }
  if (
    normalized.includes("mow") ||
    normalized.includes("grass") ||
    normalized.includes("lawn") ||
    normalized.includes("trim") ||
    normalized.includes("edg")
  ) {
    return "lawn_mower";
  }
  return "other";
}

export function getServiceVisualMeta(serviceType?: string | null): ServiceVisualMeta {
  return SERVICE_META_MAP[resolveServiceVisualKey(serviceType)];
}

function parseJsonObject(value: unknown): Record<string, unknown> | null {
  let current: unknown = value;

  for (let i = 0; i < 2; i++) {
    if (typeof current !== "string") break;
    const trimmed = current.trim();
    if (!trimmed) return null;
    try {
      current = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }

  if (!current || typeof current !== "object" || Array.isArray(current)) {
    return null;
  }

  return current as Record<string, unknown>;
}

function extractRecordServiceLabels(record: unknown): string[] {
  const parsed = parseJsonObject(record);
  if (!parsed) return [];

  const labels: string[] = [];
  for (const [key, enabled] of Object.entries(parsed)) {
    if (enabled !== true) continue;
    const trimmed = key.trim();
    if (trimmed) labels.push(trimmed);
  }

  return labels;
}

export function extractProfileServiceTags(profile: unknown): string[] {
  if (!profile || typeof profile !== "object") return [];
  const p = profile as Record<string, unknown>;

  const rawCandidates: unknown[] = [
    p.services_requested,
    p.servicesRequested,
    p.services,
    p.services_json,
    p.service_map,
    p.serviceMap,
  ];

  const labels: string[] = [];
  for (const candidate of rawCandidates) {
    labels.push(...extractRecordServiceLabels(candidate));
  }

  if (Array.isArray(p.tags)) labels.push(...p.tags.filter((t): t is string => typeof t === "string"));
  if (Array.isArray(p.service_types)) {
    labels.push(...p.service_types.filter((t): t is string => typeof t === "string"));
  }
  if (typeof p.service_type === "string") labels.push(p.service_type);

  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of labels) {
    const label = raw.trim();
    if (!label) continue;
    const dedupeKey = label.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push(label);
  }

  return result;
}

export function getProfileServiceVisualKeys(profile: unknown): ServiceVisualKey[] {
  const tags = extractProfileServiceTags(profile);
  const keys = new Set<ServiceVisualKey>();
  for (const tag of tags) {
    keys.add(resolveServiceVisualKey(tag));
  }
  return Array.from(keys);
}

export function profileMatchesServiceFilter(
  profile: unknown,
  selectedKeys: readonly ServiceVisualKey[],
  mode: "any" | "all" = "any"
): boolean {
  if (!selectedKeys.length) return true;
  const profileKeys = new Set(getProfileServiceVisualKeys(profile));

  if (mode === "all") {
    return selectedKeys.every((key) => profileKeys.has(key));
  }
  return selectedKeys.some((key) => profileKeys.has(key));
}