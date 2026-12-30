import { component$ } from "@builder.io/qwik";
import type { QRL } from "@builder.io/qwik";
import type { Job } from "~/hooks/job-handling";
import type { Team } from "~/hooks/teams-handling";
import { hexToRgba } from "~/utils/color-utils";

export interface JobEntryPillProps {
  job: Job;
  teamsMap: Map<number, Team>;
  showService?: boolean;
  compact?: boolean;
  onClick$?: QRL<(event: MouseEvent, job: Job) => void>;
}

function buildEqualSliceGradient(colors: string[], direction: "90deg" | "180deg"): string | undefined {
  if (colors.length <= 1) return undefined;

  const step = 100 / colors.length;
  const stops = colors.flatMap((color, idx) => {
    const start = (idx * step).toFixed(2);
    const end = ((idx + 1) * step).toFixed(2);
    return [`${color} ${start}%`, `${color} ${end}%`];
  });

  return `linear-gradient(${direction}, ${stops.join(", ")})`;
}

export const JobEntryPill = component$<JobEntryPillProps>(
  ({ job, teamsMap, showService = false, compact = false, onClick$ }) => {
    const jobName = job.name?.trim() || `Job #${job.id}`;
    const serviceType = job.services_requested;
    const hasValidService =
      showService && typeof serviceType === "string" && serviceType.trim().length > 0;

    const teamIds = Array.isArray(job.team_ids) ? job.team_ids : [];
    const teamColors = teamIds.map((id) => teamsMap.get(id)?.team_color || "#475569");
    const effectiveColors = teamColors.length > 0 ? teamColors : ["#475569"];

    const primaryColor = effectiveColors[0];
    const isMultiTeam = effectiveColors.length > 1;
    const isCompleted = Boolean(job.end_time);
    const isDraft = Boolean(job.draft);

    const tintedColors = effectiveColors.map((color) => hexToRgba(color, 0.14));
    const bgGradient = buildEqualSliceGradient(tintedColors, "90deg");
    const borderGradient = buildEqualSliceGradient(effectiveColors, "180deg");

    const pillStyle: Record<string, string | undefined> = isCompleted
      ? {
          backgroundColor: undefined,
          backgroundImage: isMultiTeam ? buildEqualSliceGradient(effectiveColors.map((c) => hexToRgba(c, 0.08)), "90deg") : undefined,
          borderLeftColor: isMultiTeam ? "transparent" : primaryColor,
          borderImageSlice: isMultiTeam ? "1" : undefined,
          borderImageSource: isMultiTeam ? borderGradient : undefined,
        }
      : isDraft
        ? {
            backgroundColor: undefined,
            backgroundImage: isMultiTeam ? bgGradient : undefined,
            borderLeftColor: undefined,
          }
        : {
            backgroundColor: isMultiTeam ? undefined : hexToRgba(primaryColor, 0.12),
            backgroundImage: isMultiTeam ? bgGradient : undefined,
            borderLeftColor: isMultiTeam ? "transparent" : primaryColor,
            borderImageSlice: isMultiTeam ? "1" : undefined,
            borderImageSource: isMultiTeam ? borderGradient : undefined,
          };

    return (
      <div
        onClick$={(e) => {
          if (onClick$) {
            e.stopPropagation();
            onClick$(e, job);
          }
        }}
        class={[
          "w-full rounded transition truncate flex items-center justify-between gap-1 text-left",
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
        style={pillStyle}
        title={`${jobName}${isDraft ? " [Draft]" : ""}${hasValidService ? ` - ${serviceType}` : ""}${isCompleted ? " (Completed)" : ""}`}
      >
        <div class="min-w-0 flex-1">
          <span
            class={[
              "font-semibold block truncate",
              isCompleted
                ? "line-through text-gray-400"
                : isDraft
                  ? "text-amber-900"
                  : isMultiTeam
                    ? "text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]"
                    : "",
            ]}
            style={isCompleted || isDraft || isMultiTeam ? undefined : { color: primaryColor }}
          >
            {jobName}
          </span>
          {hasValidService && (
            <span
              class={[
                "block text-[10px] truncate",
                isCompleted
                  ? "line-through text-gray-300"
                  : isDraft
                    ? "text-amber-700/80"
                    : isMultiTeam
                      ? "text-slate-700 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]"
                      : "text-gray-500",
              ]}
            >
              {serviceType}
            </span>
          )}
        </div>

        {isDraft && (
          <span class="shrink-0 text-[9px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-200/90 text-amber-900">
            Draft
          </span>
        )}
      </div>
    );
  }
);