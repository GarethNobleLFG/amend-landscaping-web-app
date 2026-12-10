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

export const JobEntryPill = component$<JobEntryPillProps>(
  ({ job, teamsMap, showService = false, compact = false, onClick$ }) => {
    const jobName = job.name?.trim() || `Job #${job.id}`;
    const serviceType = job.services_requested;
    const hasValidService =
      showService && typeof serviceType === "string" && serviceType.trim().length > 0;

    const team = job.team_id ? teamsMap.get(job.team_id) : null;
    const teamColor = team?.team_color || "#475569";
    const bgTint = hexToRgba(teamColor, 0.12);
    const isCompleted = Boolean(job.end_time);
    const isDraft = Boolean(job.draft);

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
          compact ? "px-1.5 py-1 text-[10px] sm:text-xs font-semibold leading-tight" : "px-2 py-1 text-xs font-medium leading-tight",
          onClick$ ? "cursor-pointer hover:opacity-90" : "",
          isCompleted
            ? "opacity-60 bg-slate-50 border-l-2"
            : isDraft
              ? "border border-dashed border-amber-400 bg-amber-50/70"
              : "border-l-2",
        ]}
        style={{
          backgroundColor: isCompleted ? undefined : isDraft ? undefined : bgTint,
          borderLeftColor: isDraft ? undefined : teamColor,
        }}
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
                  : "",
            ]}
            style={isCompleted || isDraft ? undefined : { color: teamColor }}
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