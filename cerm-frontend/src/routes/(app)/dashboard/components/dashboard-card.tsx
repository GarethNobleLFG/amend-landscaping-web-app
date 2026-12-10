import { component$ } from "@builder.io/qwik";
import type { QRL } from "@builder.io/qwik";
import { hexToRgba } from "~/utils/color-utils";

export type DashboardMetricType =
  | "job"
  | "services"
  | "status"
  | "count"
  | "percentage"
  | "custom";

export type DashboardCardVariant = "row" | "card";

export interface DashboardCardProps {
  name: string;
  metricType: DashboardMetricType;
  value?: string | number | null;
  subtitle?: string;
  color?: string;
  variant?: DashboardCardVariant;
  isCompleted?: boolean;
  isDraft?: boolean;
  compact?: boolean;
  onClick$?: QRL<(event: MouseEvent) => void>;
}

function formatMetricValue(
  metricType: DashboardMetricType,
  value: string | number | null | undefined
): string | null {
  if (value === null || value === undefined || value === "") return null;

  if (metricType === "percentage" && typeof value === "number") {
    return `${Math.round(value)}%`;
  }

  return String(value);
}

export const DashboardCard = component$<DashboardCardProps>(
  ({
    name,
    metricType,
    value,
    subtitle,
    color = "#475569",
    variant = "row",
    isCompleted = false,
    isDraft = false,
    compact = false,
    onClick$,
  }) => {
    const formattedValue = formatMetricValue(metricType, value);
    const bgTint = hexToRgba(color, 0.12);

    if (variant === "card") {
      return (
        <div
          onClick$={(e) => {
            if (onClick$) {
              e.stopPropagation();
              onClick$(e);
            }
          }}
          class={[
            "w-full bg-white rounded-2xl p-4 sm:p-5 transition flex flex-col justify-between gap-2 min-w-0",
            onClick$ ? "cursor-pointer hover:bg-slate-50/60" : "",
          ]}
          title={`${name}${formattedValue ? ` — ${formattedValue}` : ""}${subtitle ? ` (${subtitle})` : ""}`}
        >
          <div class="flex items-center justify-between gap-2 min-w-0">
            <div class="flex items-center gap-2 min-w-0">
              <span
                class="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: isDraft ? "#d97706" : color }}
              />
              <span class="text-xs sm:text-sm font-semibold text-slate-600 truncate">
                {name}
              </span>
            </div>

            {isDraft && (
              <span class="shrink-0 text-[9px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                Draft
              </span>
            )}
          </div>

          <div class="flex items-baseline justify-between gap-2 min-w-0">
            {formattedValue !== null ? (
              <span class="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums truncate">
                {formattedValue}
              </span>
            ) : (
              <span class="text-sm font-semibold text-slate-400">-</span>
            )}

            {subtitle && (
              <span class="text-[11px] text-slate-400 truncate">
                {subtitle}
              </span>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        onClick$={(e) => {
          if (onClick$) {
            e.stopPropagation();
            onClick$(e);
          }
        }}
        class={[
          "w-full rounded transition flex items-center justify-between gap-1.5 text-left min-w-0",
          compact
            ? "px-1.5 py-1 text-[10px] sm:text-xs font-semibold leading-tight"
            : "px-2 py-1 text-xs font-medium leading-tight",
          onClick$ ? "cursor-pointer hover:opacity-90" : "",
          isCompleted
            ? "opacity-60 bg-slate-50 border-l-2"
            : isDraft
              ? "border border-dashed border-amber-400 bg-amber-50/70"
              : "border-l-2",
        ]}
        style={{
          backgroundColor: isCompleted ? undefined : isDraft ? undefined : bgTint,
          borderLeftColor: isDraft ? undefined : color,
        }}
        title={`${name}${formattedValue ? ` — ${formattedValue}` : ""}${subtitle ? ` (${subtitle})` : ""}`}
      >
        <div class="min-w-0 flex-1">
          <span
            class={[
              "font-semibold block truncate",
              isCompleted
                ? "line-through text-gray-400"
                : isDraft
                  ? "text-amber-900"
                  : "",
            ]}
            style={isCompleted || isDraft ? undefined : { color }}
          >
            {name}
          </span>

          {subtitle && (
            <span
              class={[
                "block text-[10px] truncate",
                isCompleted
                  ? "line-through text-gray-300"
                  : isDraft
                    ? "text-amber-700/80"
                    : "text-gray-500",
              ]}
            >
              {subtitle}
            </span>
          )}
        </div>

        <div class="flex items-center gap-1 shrink-0">
          {formattedValue && (
            <span
              class={[
                "font-bold tabular-nums truncate max-w-[90px]",
                compact ? "text-[10px]" : "text-[11px]",
                isCompleted ? "text-gray-400" : "text-slate-700",
              ]}
            >
              {formattedValue}
            </span>
          )}

          {isDraft && (
            <span class="text-[9px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-200/90 text-amber-900">
              Draft
            </span>
          )}
        </div>
      </div>
    );
  }
);