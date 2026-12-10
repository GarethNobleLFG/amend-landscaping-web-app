import { component$ } from "@builder.io/qwik";
import type { QRL } from "@builder.io/qwik";

export type AdminMetricType = "count" | "percentage" | "custom";

export interface TeamBreakdownItem {
  teamId: number | string;
  teamName: string;
  teamColor: string;
  count: number;
}

export interface AdminDashboardCardProps {
  name: string;
  metricType: AdminMetricType;
  value?: string | number | null;
  subtitle?: string;
  color?: string;
  breakdown?: TeamBreakdownItem[];
  isDraft?: boolean;
  onClick$?: QRL<(event: MouseEvent) => void>;
}

function formatMetricValue(
  metricType: AdminMetricType,
  value: string | number | null | undefined
): string | null {
  if (value === null || value === undefined || value === "") return null;

  if (metricType === "percentage" && typeof value === "number") {
    return `${Math.round(value)}%`;
  }

  return String(value);
}

export const AdminDashboardCard = component$<AdminDashboardCardProps>(
  ({
    name,
    metricType,
    value,
    subtitle,
    color = "#475569",
    breakdown = [],
    isDraft = false,
    onClick$,
  }) => {
    const formattedValue = formatMetricValue(metricType, value);

    return (
      <div
        onClick$={(e) => {
          if (onClick$) {
            e.stopPropagation();
            onClick$(e);
          }
        }}
        class={[
          "w-full bg-white rounded-2xl p-4 sm:p-5 transition flex flex-col justify-between gap-3 min-w-0",
          onClick$ ? "cursor-pointer hover:bg-slate-50/60" : "",
        ]}
        title={`${name}${formattedValue ? ` — ${formattedValue}` : ""}${subtitle ? ` (${subtitle})` : ""}`}
      >
        <div class="space-y-2">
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

        {breakdown.length > 0 && (
          <div class="pt-2 border-t border-slate-100 overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th class="py-1 pr-2 font-bold">Team</th>
                  <th class="py-1 pl-2 text-right font-bold">Jobs</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-xs">
                {breakdown.map((row) => (
                  <tr key={String(row.teamId)}>
                    <td class="py-1.5 pr-2 min-w-0">
                      <div class="flex items-center gap-2 min-w-0">
                        <span
                          class="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: row.teamColor }}
                        />
                        <span class="font-medium text-slate-700 truncate">
                          {row.teamName}
                        </span>
                      </div>
                    </td>
                    <td class="py-1.5 pl-2 text-right font-bold text-slate-800 tabular-nums">
                      {row.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }
);