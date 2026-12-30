import { component$, useSignal, useVisibleTask$, $, type PropFunction } from "@builder.io/qwik";
import type { Team } from "~/hooks/teams-handling";
import type { JobProfile, PaginatedJobProfilesResponse } from "~/hooks/job-profile-handling";
import type { Service } from "~/hooks/amend-api-handling";
import type { RepeatInterval } from "~/hooks/job-handling";
import { IconX } from "../../../../components/ui/icons";
import { useNotification } from "~/components/ui/notification-toast";
import { parseServices } from "~/utils/service-utils";
import { shouldWarnTeamEmail } from "~/utils/date-utils";
import { ServicesChecklist } from "~/components/ui/services-checklist";
import { AutoResizeTextarea } from "~/components/ui/auto-resize-textarea";
import { EmailConfirmModal } from "./email-confirm-modal";

interface CreateModalProps {
  selectedDateStr: string; // Format: YYYY-MM-DD
  teams: Team[];
  availableServices?: Service[];
  createAction: any;
  unDraftAction?: any;
  searchProfiles$?: PropFunction<
    (params: {
      q: string;
      limit?: number;
      offset?: number;
      token?: string;
    }) => Promise<PaginatedJobProfilesResponse>
  >;
  onClose$: PropFunction<() => void>;
}

export const CreateModal = component$(({
  selectedDateStr,
  teams,
  availableServices = [],
  createAction,
  searchProfiles$,
  onClose$,
}: CreateModalProps) => {
  const selectedTeamIds = useSignal<number[]>(teams.length > 0 ? [teams[0].id] : []);
  const scheduledDayInput = useSignal(selectedDateStr);
  const jobPayoutInput = useSignal("");
  const notesInput = useSignal("");
  const isDraft = useSignal(false);

  const repeatInterval = useSignal<RepeatInterval>("");
  const repeatOccurrencesInput = useSignal("2");

  const selectedProfile = useSignal<JobProfile | null>(null);
  const searchResults = useSignal<JobProfile[]>([]);
  const isSearchingProfiles = useSignal(false);

  // Requested services signal, prefilled from the selected client profile
  const selectedServices = useSignal<Record<string, boolean>>({});

  const profileSearch = useSignal("");
  const teamSearch = useSignal("");
  const isProfileDropdownOpen = useSignal(false);
  const isTeamDropdownOpen = useSignal(false);
  const profileBoxRef = useSignal<HTMLElement>();
  const teamBoxRef = useSignal<HTMLElement>();

  const isConfirmEmailOpen = useSignal(false);
  const isSubmitting = useSignal(false);
  const errorMessage = useSignal("");
  const notify = useNotification();

  // Close dropdowns when clicking outside their containers
  useVisibleTask$(({ cleanup }) => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;

      const profileContainer = profileBoxRef.value;
      if (profileContainer && !profileContainer.contains(target)) {
        isProfileDropdownOpen.value = false;
      }

      const teamContainer = teamBoxRef.value;
      if (teamContainer && !teamContainer.contains(target)) {
        isTeamDropdownOpen.value = false;
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    cleanup(() => {
      document.removeEventListener("pointerdown", handlePointerDown);
    });
  });

  // Fetch matching approved job profiles when dropdown is open and query changes
  useVisibleTask$(({ track, cleanup }) => {
    const query = track(() => profileSearch.value).trim();
    const isOpen = track(() => isProfileDropdownOpen.value);

    if (!isOpen || !searchProfiles$ || !query) {
      searchResults.value = [];
      isSearchingProfiles.value = false;
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      isSearchingProfiles.value = true;
      try {
        const res = await searchProfiles$({ q: query, limit: 20, offset: 0 });
        if (!cancelled) {
          searchResults.value = res.items ?? [];
        }
      } catch {
        if (!cancelled) {
          searchResults.value = [];
        }
      } finally {
        if (!cancelled) {
          isSearchingProfiles.value = false;
        }
      }
    }, 200);

    cleanup(() => {
      cancelled = true;
      clearTimeout(timer);
    });
  });

  const filteredTeams = teams.filter((t) =>
    (t.name || "").toLowerCase().includes(teamSearch.value.toLowerCase())
  );
  const selectedTeams = teams.filter((t) => selectedTeamIds.value.includes(t.id));

  const toggleTeam = $((teamId: number) => {
    if (selectedTeamIds.value.includes(teamId)) {
      selectedTeamIds.value = selectedTeamIds.value.filter((id) => id !== teamId);
    } else {
      selectedTeamIds.value = [...selectedTeamIds.value, teamId];
    }
  });

  const serviceKeys = availableServices.length > 0
    ? availableServices.map((s) => s.name)
    : [];

  const applyProfileDefaults = $((profile: JobProfile | null) => {
    if (!profile) {
      selectedServices.value = {};
      jobPayoutInput.value = "";
      return;
    }

    jobPayoutInput.value =
      profile.job_payout != null && !Number.isNaN(Number(profile.job_payout))
        ? String(profile.job_payout)
        : "";

    const parsed = parseServices(profile.services_requested);
    const nextServices: Record<string, boolean> = {};
    for (const key of serviceKeys) {
      nextServices[key] = Boolean(parsed[key]);
    }
    for (const [key, val] of Object.entries(parsed)) {
      if (!(key in nextServices)) {
        nextServices[key] = Boolean(val);
      }
    }
    selectedServices.value = nextServices;
  });

  const isRepeating = repeatInterval.value === "weekly" || repeatInterval.value === "monthly" || repeatInterval.value === "biweekly";

  const submitJob = $(async () => {
    if (isSubmitting.value) return;
    if (!selectedProfile.value || !scheduledDayInput.value) {
      errorMessage.value = "Client profile and scheduled day are required.";
      return;
    }

    const trimmedPayout = jobPayoutInput.value.trim();
    let parsedPayout: number | null = null;
    if (trimmedPayout !== "") {
      const numericPayout = Number(trimmedPayout);
      if (Number.isNaN(numericPayout) || numericPayout < 0) {
        errorMessage.value = "Job payout must be a valid non-negative number.";
        return;
      }
      parsedPayout = numericPayout;
    }

    const activeRepeatInterval: RepeatInterval =
      repeatInterval.value === "weekly" || repeatInterval.value === "monthly" || repeatInterval.value === "biweekly"
        ? repeatInterval.value
        : "";

    let parsedOccurrences = 0;
    if (activeRepeatInterval !== "") {
      const numericOccurrences = Number(repeatOccurrencesInput.value);
      if (!Number.isInteger(numericOccurrences) || numericOccurrences < 2) {
        errorMessage.value = "Repeat occurrences must be a whole number of at least 2.";
        return;
      }
      parsedOccurrences = numericOccurrences;
    }

    const draftMode = isDraft.value;
    errorMessage.value = "";
    isSubmitting.value = true;
    notify.loading(
      draftMode
        ? parsedOccurrences > 1
          ? `Saving ${parsedOccurrences} draft jobs...`
          : "Saving draft job..."
        : parsedOccurrences > 1
          ? `Scheduling ${parsedOccurrences} jobs...`
          : "Scheduling job..."
    );
    isConfirmEmailOpen.value = false;
    onClose$();

    try {
      const res = await createAction.submit({
        job_profile_id: selectedProfile.value.id,
        team_ids: selectedTeamIds.value,
        job_payout: trimmedPayout === "" ? null : parsedPayout,
        scheduled_day: scheduledDayInput.value,
        notes: notesInput.value ? notesInput.value : null,
        services_requested: selectedServices.value,
        draft: draftMode,
        repeat_interval: activeRepeatInterval,
        repeat_occurrences: parsedOccurrences,
      });

      const isOk = res?.status === 200 || res?.value?.success;

      if (isOk) {
        const createdCount = Array.isArray(res?.value?.ids) ? res.value.ids.length : 1;
        if (draftMode) {
          notify.success(
            createdCount > 1 ? `${createdCount} draft jobs saved!` : "Draft job saved!"
          );
        } else {
          notify.success(
            createdCount > 1
              ? `${createdCount} jobs scheduled successfully!`
              : "Job scheduled successfully!"
          );
        }
      } else {
        notify.error(res?.value?.message || "Failed to schedule job.");
      }
    } catch {
      notify.error("Network error. Please try again.");
    } finally {
      isSubmitting.value = false;
    }
  });

  const handleSubmit = $(async () => {
    if (isSubmitting.value) return;
    if (!selectedProfile.value || !scheduledDayInput.value) {
      errorMessage.value = "Client profile and scheduled day are required.";
      return;
    }

    if (
      shouldWarnTeamEmail({
        draft: isDraft.value,
        scheduledDay: scheduledDayInput.value,
      })
    ) {
      isConfirmEmailOpen.value = true;
      return;
    }

    await submitJob();
  });

  return (
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div class="bg-white rounded-3xl max-w-xl w-full p-8 shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between gap-3 mb-6">
          <h3 class="text-2xl font-extrabold text-gray-900">Schedule New Job</h3>

          <div class="flex items-center gap-2">
            <label
              class={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all select-none cursor-pointer ${isDraft.value
                  ? "bg-amber-50 border-amber-300 text-amber-800"
                  : "bg-slate-50 border-gray-200 text-gray-600 hover:bg-slate-100"
                }`}
            >
              <input
                type="checkbox"
                checked={isDraft.value}
                disabled={isSubmitting.value}
                onChange$={(e) => (isDraft.value = (e.target as HTMLInputElement).checked)}
                class="w-3.5 h-3.5 rounded accent-amber-600 cursor-pointer"
              />
              <span>Draft</span>
            </label>

            <button
              type="button"
              onClick$={onClose$}
              disabled={isSubmitting.value}
              class="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-slate-100 transition-all disabled:opacity-50 cursor-pointer"
            >
              <IconX class="w-5 h-5" />
            </button>
          </div>
        </div>

        {errorMessage.value && (
          <div class="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {errorMessage.value}
          </div>
        )}

        <div class="space-y-5 mb-6">
          {/* 1. Job Profile Typeahead Input + Dropdown */}
          <div ref={profileBoxRef} class="relative">
            <label class="block text-xs font-semibold text-gray-500 mb-1">Job Profile *</label>
            <div class="relative flex items-center">
              <input
                type="text"
                placeholder="Search approved profiles by name..."
                value={profileSearch.value}
                onFocus$={() => {
                  isProfileDropdownOpen.value = true;
                }}
                onInput$={(e) => {
                  const val = (e.target as HTMLInputElement).value;
                  profileSearch.value = val;
                  if (selectedProfile.value && val !== selectedProfile.value.name) {
                    selectedProfile.value = null;
                  }
                  isProfileDropdownOpen.value = true;
                }}
                class="w-full px-3.5 py-2.5 pr-9 bg-slate-50 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              {selectedProfile.value && (
                <button
                  type="button"
                  onClick$={async () => {
                    selectedProfile.value = null;
                    profileSearch.value = "";
                    searchResults.value = [];
                    isProfileDropdownOpen.value = false;
                    await applyProfileDefaults(null);
                  }}
                  aria-label="Clear selected profile"
                  class="absolute right-2.5 p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <IconX class="w-4 h-4" />
                </button>
              )}
            </div>

            {isProfileDropdownOpen.value && (
              <div class="absolute z-20 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-2xl shadow-xl p-2 max-h-48 overflow-y-auto space-y-1">
                {!profileSearch.value.trim() ? (
                  <div class="px-3 py-2 text-xs text-gray-400 italic">Start searching</div>
                ) : isSearchingProfiles.value ? (
                  <div class="px-3 py-2 text-xs text-gray-400 italic">Searching profiles...</div>
                ) : searchResults.value.length > 0 ? (
                  searchResults.value.map((profile) => (
                    <div
                      key={profile.id}
                      onClick$={async () => {
                        selectedProfile.value = profile;
                        profileSearch.value = profile.name;
                        isProfileDropdownOpen.value = false;
                        await applyProfileDefaults(profile);
                      }}
                      class="px-3 py-2 text-xs font-medium text-gray-700 hover:bg-green-50 hover:text-green-700 rounded-xl cursor-pointer transition-all flex items-center justify-between"
                    >
                      <span class="font-semibold">{profile.name}</span>
                      <span class="text-[11px] text-gray-400">
                        {profile.is_commercial ? "Commercial" : "Residential"}
                        {profile.city ? ` • ${profile.city}` : profile.address ? ` • ${profile.address}` : ""}
                      </span>
                    </div>
                  ))
                ) : (
                  <div class="px-3 py-2 text-xs text-gray-400 italic">No matching profiles found</div>
                )}
              </div>
            )}
          </div>

          {/* 2. Job Payout */}
          <div>
            <label class="block text-xs font-semibold text-gray-500 mb-1">
              Job Payout ($) (Optional) (Auto fills from profile&apos;s avg. payout)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={jobPayoutInput.value}
              onInput$={(e) => (jobPayoutInput.value = (e.target as HTMLInputElement).value)}
              class="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* 3. Requested Services Checklist */}
          <ServicesChecklist
            services={selectedServices}
            availableServiceKeys={serviceKeys}
            label="Requested Services for This Job"
            titleClass="block text-xs font-semibold text-gray-500 mb-1"
          />

          {/* 4. Job Notes */}
          <AutoResizeTextarea
            id="create-job-notes"
            label="Job Specific Notes (Visible to Crew) (Optional)"
            signal={notesInput}
            rows={3}
            minHeight={88}
            placeholder="Instructions or notes for this job..."
          />

          {/* 5. Multi-Select Team Typeahead Dropdown */}
          <div ref={teamBoxRef} class="relative">
            <label class="block text-xs font-semibold text-gray-500 mb-1">Assigned Teams</label>
            <div
              onClick$={() => (isTeamDropdownOpen.value = !isTeamDropdownOpen.value)}
              class="w-full min-h-[42px] px-3 py-2 bg-slate-50 rounded-xl border border-gray-200 text-sm flex items-center justify-between gap-2 cursor-pointer"
            >
              <div class="flex flex-wrap items-center gap-1.5 min-w-0">
                {selectedTeams.length > 0 ? (
                  selectedTeams.map((team) => (
                    <span
                      key={team.id}
                      class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
                      style={{ backgroundColor: team.team_color || "#16a34a" }}
                    >
                      <span>{team.name}</span>
                      <button
                        type="button"
                        onClick$={(e) => {
                          e.stopPropagation();
                          toggleTeam(team.id);
                        }}
                        aria-label={`Remove ${team.name}`}
                        class="hover:opacity-80 cursor-pointer"
                      >
                        <IconX class="w-3 h-3" />
                      </button>
                    </span>
                  ))
                ) : (
                  <span class="text-gray-400">Select teams...</span>
                )}
              </div>
              <span class="text-xs text-gray-400 flex-shrink-0">&#9660;</span>
            </div>

            {isTeamDropdownOpen.value && (
              <div class="absolute z-20 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-2xl shadow-xl p-2 space-y-2">
                <input
                  type="text"
                  placeholder="Search teams..."
                  value={teamSearch.value}
                  onInput$={(e) => (teamSearch.value = (e.target as HTMLInputElement).value)}
                  class="w-full px-3 py-1.5 bg-slate-50 rounded-xl border border-gray-200 text-xs focus:outline-none"
                />
                <div class="max-h-40 overflow-y-auto space-y-1">
                  {filteredTeams.length > 0 ? (
                    filteredTeams.map((t) => {
                      const isSelected = selectedTeamIds.value.includes(t.id);
                      return (
                        <div
                          key={t.id}
                          onClick$={() => toggleTeam(t.id)}
                          class={`px-3 py-2 text-xs font-medium rounded-xl cursor-pointer transition-all flex items-center justify-between gap-2 ${
                            isSelected
                              ? "bg-green-50 text-green-800 font-semibold"
                              : "text-gray-700 hover:bg-slate-50"
                          }`}
                        >
                          <div class="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              readOnly
                              class="w-3.5 h-3.5 rounded accent-green-600 pointer-events-none"
                            />
                            {t.team_color && (
                              <div
                                class="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                style={{ backgroundColor: t.team_color }}
                              />
                            )}
                            <span class="truncate">{t.name}</span>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div class="px-3 py-2 text-xs text-gray-400 italic">No teams found</div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 6. Scheduled Day */}
          <div>
            <label class="block text-xs font-semibold text-gray-500 mb-1">Scheduled Date *</label>
            <input
              type="date"
              required
              value={scheduledDayInput.value}
              onInput$={(e) => (scheduledDayInput.value = (e.target as HTMLInputElement).value)}
              class="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* 7. Recurring Schedule */}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <label class="block text-xs font-semibold text-gray-500 mb-1">Repeat</label>
              <select
                value={repeatInterval.value}
                onChange$={(e) => {
                  repeatInterval.value = (e.target as HTMLSelectElement).value as RepeatInterval;
                }}
                class="w-full h-[42px] px-3.5 bg-slate-50 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 cursor-pointer"
              >
                <option value="">Does not repeat</option>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Bi-Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            {isRepeating && (
              <div>
                <label class="block text-xs font-semibold text-gray-500 mb-1">Occurrences *</label>
                <input
                  type="number"
                  min="2"
                  step="1"
                  value={repeatOccurrencesInput.value}
                  onInput$={(e) => (repeatOccurrencesInput.value = (e.target as HTMLInputElement).value)}
                  class="w-full h-[42px] px-3.5 bg-slate-50 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            )}
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick$={onClose$}
            disabled={isSubmitting.value}
            class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-gray-700 text-sm font-semibold rounded-xl transition-all disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick$={handleSubmit}
            disabled={isSubmitting.value}
            class={`min-w-[130px] h-[42px] px-5 py-2.5 text-white text-sm font-semibold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer ${isDraft.value ? "bg-amber-600 hover:bg-amber-700" : "bg-green-600 hover:bg-green-700"
              }`}
          >
            <span>
              {isSubmitting.value
                ? isDraft.value
                  ? "Saving..."
                  : "Scheduling..."
                : isDraft.value
                  ? "Save Draft"
                  : isRepeating
                    ? "Schedule Jobs"
                    : "Schedule Job"}
            </span>
          </button>
        </div>
      </div>

      <EmailConfirmModal
        open={isConfirmEmailOpen.value}
        title="Schedule Job"
        message="This action will notify the corresponding team by email. Confirm?"
        confirmLabel={isRepeating ? "Schedule Jobs" : "Schedule Job"}
        loading={isSubmitting.value}
        onCancel$={$(() => {
          isConfirmEmailOpen.value = false;
        })}
        onConfirm$={submitJob}
      />
    </div>
  );
});