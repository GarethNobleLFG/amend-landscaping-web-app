import { component$ } from "@builder.io/qwik";
import type { QRL } from "@builder.io/qwik";
import { formatHoursAndMinutes } from "~/utils/formatters";

export type DashboardMetricFormat =
  | "percentage"
  | "currency"
  | "integer"
  | "decimal"
  | "duration";

export interface DashboardCardProps {
  title: string;
  value?: number | null;
  format?: DashboardMetricFormat;
  color?: string;
  onClick$?: QRL<(event: MouseEvent) => void>;
}

function formatMetricValue(
  value: number | null | undefined,
  format: DashboardMetricFormat
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }

  switch (format) {
    case "percentage":
      return `${Math.round(value)}%`;
    case "currency":
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value);
    case "integer":
      return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 0,
      }).format(Math.round(value));
    case "decimal":
      return new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 2,
      }).format(value);
    case "duration":
      return formatHoursAndMinutes(value);
  }
}

export const DashboardCard = component$<DashboardCardProps>(
  ({ title, value, format = "integer", color = "#0f172a", onClick$ }) => {
    const formattedValue = formatMetricValue(value, format);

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
        title={`${title}: ${formattedValue}`}
      >
        <span class="text-xs sm:text-sm font-semibold text-slate-600 truncate">
          {title}
        </span>

        <span
          class="text-2xl sm:text-3xl font-extrabold tabular-nums truncate"
          style={{ color }}
        >
          {formattedValue}
        </span>
      </div>
    );
  }
);