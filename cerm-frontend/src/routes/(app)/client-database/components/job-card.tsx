import { component$, type PropFunction } from "@builder.io/qwik";
import type { JobProfile } from "../../../../hooks/job-profile-handling";
import {
  IconEye,
  IconPencil,
  IconCopy,
  IconTrash,
  IconHistory,
  IconLeaf,
  IconSnowflake,
  IconLawnMower,
  IconBushTrim,
  IconJunkRemoval,
  IconWeedRemoval,
  IconSeasonalCleanup,
  IconServiceDefault,
  IconShovel,
} from "../../../../components/ui/icons";
import {
  extractProfileServiceTags,
  resolveServiceVisualKey,
  type ServiceVisualKey,
} from "../../../../utils/service-tag";

interface JobCardProps {
  profile: JobProfile;
  daysSinceLastJob?: number | null;
  hasNoJobs?: boolean;
  onView$: PropFunction<(profile: JobProfile) => void>;
  onEdit$: PropFunction<(profile: JobProfile) => void>;
  onCopy$?: PropFunction<(profile: JobProfile) => void>;
  onDelete$: PropFunction<(profile: JobProfile) => void>;
  onHistory$?: PropFunction<(profile: JobProfile) => void>;
}

const ServiceGlyph = component$<{ visualKey: ServiceVisualKey; title: string }>((props) => {
  return (
    <span
      class="inline-flex items-center justify-center text-slate-500"
      title={props.title}
      aria-label={props.title}
    >
      {props.visualKey === "leaf_removal" && <IconLeaf class="w-5 h-5 shrink-0" />}
      {props.visualKey === "snow_removal" && <IconSnowflake class="w-5 h-5 shrink-0" />}
      {props.visualKey === "lawn_mower" && <IconLawnMower class="w-5 h-5 shrink-0" />}
      {props.visualKey === "landscaping" && <IconShovel class="w-5 h-5 shrink-0" />}
      {props.visualKey === "bush_trimming" && <IconBushTrim class="w-5 h-5 shrink-0" />}
      {props.visualKey === "junk_removal" && <IconJunkRemoval class="w-5 h-5 shrink-0" />}
      {props.visualKey === "weed_removal" && <IconWeedRemoval class="w-5 h-5 shrink-0" />}
      {props.visualKey === "seasonal_cleanup" && <IconSeasonalCleanup class="w-5 h-5 shrink-0" />}
      {props.visualKey === "other" && <IconServiceDefault class="w-5 h-5 shrink-0" />}
    </span>
  );
});

export const JobCard = component$<JobCardProps>(
  ({ profile, daysSinceLastJob, hasNoJobs, onView$, onEdit$, onCopy$, onDelete$, onHistory$ }) => {
    const isInactive = !profile.active;
    const showNoJobsBadge = !isInactive && Boolean(hasNoJobs);
    const showDaysBadge =
      !isInactive && !showNoJobsBadge && typeof daysSinceLastJob === "number" && daysSinceLastJob >= 0;
    const dayLabel = daysSinceLastJob === 1 ? "1 day" : `${daysSinceLastJob} days`;
    const serviceTags = extractProfileServiceTags(profile);

    return (
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 p-3.5 bg-white hover:bg-slate-200/80 rounded-xl transition-all group">
        <div class="flex flex-wrap items-center gap-2 min-w-0">
          <span class="font-semibold text-gray-900 text-sm break-words">{profile.name}</span>

          {isInactive && (
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide bg-slate-200 text-slate-700 whitespace-nowrap flex-shrink-0">
              INACTIVE
            </span>
          )}

          {showNoJobsBadge && (
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
              This profile has not had a job scheduled for it yet
            </span>
          )}

          {showDaysBadge && (
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
              {dayLabel} since last job, and no new job dates scheduled
            </span>
          )}

          {serviceTags.length > 0 && (
            <div class="flex items-center gap-1.5 pl-0.5 flex-shrink-0">
              {serviceTags.map((tagLabel) => (
                <ServiceGlyph
                  key={tagLabel}
                  visualKey={resolveServiceVisualKey(tagLabel)}
                  title={tagLabel}
                />
              ))}
            </div>
          )}
        </div>

        <div class="flex items-center justify-end gap-1.5 flex-shrink-0 pt-1 sm:pt-0 border-t border-slate-100 sm:border-t-0">
          {onHistory$ && (
            <button
              type="button"
              onClick$={() => onHistory$(profile)}
              class="p-2 rounded-lg bg-white text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 transition-all cursor-pointer"
              title="Job History"
            >
              <IconHistory class="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick$={() => onView$(profile)}
            class="p-2 rounded-lg bg-white text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-all cursor-pointer"
            title="View Profile"
          >
            <IconEye class="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick$={() => onEdit$(profile)}
            class="p-2 rounded-lg bg-white text-gray-600 hover:text-amber-600 hover:bg-amber-50 transition-all cursor-pointer"
            title="Edit Profile"
          >
            <IconPencil class="w-4 h-4" />
          </button>

          {onCopy$ && (
            <button
              type="button"
              onClick$={() => onCopy$(profile)}
              class="p-2 rounded-lg bg-white text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 transition-all cursor-pointer"
              title="Copy Profile"
              aria-label="Copy Profile"
            >
              <IconCopy class="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick$={() => onDelete$(profile)}
            class="p-2 rounded-lg bg-white text-gray-600 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
            title="Delete Profile"
          >
            <IconTrash class="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }
);