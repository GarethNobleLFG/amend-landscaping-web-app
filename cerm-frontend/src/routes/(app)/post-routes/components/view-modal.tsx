import { component$, useSignal, $, type PropFunction } from "@builder.io/qwik";
import type { Job } from "~/hooks/job-handling";
import type { Team } from "~/hooks/teams-handling";
import { IconX, IconEdit, IconTrash } from "../../../../components/ui/icons";
import { CompletedDetailsCard } from "../../../../components/ui/completed-details-card";
import { MarkCompleteModal } from "./mark-complete-modal";
import { useNotification } from "~/components/ui/notification-toast";
import { parseServices } from "~/utils/service-utils";
import { shouldWarnTeamEmail } from "~/utils/date-utils";
import { ServicesList } from "~/components/ui/services-list";
import { EmailConfirmModal } from "./email-confirm-modal";

interface ViewModalProps {
  job: Job;
  teamsMap: Map<number, Team>;
  deleteAction: any;
  updateCompletionAction?: any;
  unDraftAction?: any;
  onClose$: PropFunction<() => void>;
  onEdit$: PropFunction<(job: Job) => void>;
}

export const ViewModal = component$<ViewModalProps>(({
  job,
  teamsMap,
  deleteAction,
  updateCompletionAction,
  unDraftAction,
  onClose$,
  onEdit$,
}) => {
  const isDeleting = useSignal(false);
  const isUnDrafting = useSignal(false);
  const isConfirmPublishOpen = useSignal(false);
  const isConfirmDeleteOpen = useSignal(false);
  const errorMessage = useSignal("");
  const isMarkCompleteOpen = useSignal(false);
  const notify = useNotification();
  const truncatedTooltipId = useSignal<number | null>(null);

  const isDraft = Boolean(job.draft);
  const isCompleted = Boolean(job.end_time);
  const customerName = job.name?.trim() || `Job #${job.id}`;
  const fullAddress = job.address?.trim() ? job.address : "N/A";

  const assignedTeamIDs = Array.isArray(job.team_ids) ? job.team_ids : [];
  const assignedTeams = assignedTeamIDs.map((teamId) => {
    const team = teamsMap.get(teamId);
    return {
      id: teamId,
      name: team?.name || "Team no longer exists",
      color: team?.team_color || "#000000ff",
    };
  });

  const resolvedServices = parseServices(job.services_requested);

  const submitUnDraft = $(async () => {
    if (!unDraftAction || isUnDrafting.value || isDeleting.value) return;
    isUnDrafting.value = true;
    errorMessage.value = "";
    notify.loading("Publishing draft job...");
    isConfirmPublishOpen.value = false;
    onClose$();

    try {
      const res = await unDraftAction.submit({
        id: job.id,
        scheduled_day: job.scheduled_day ?? null,
      });
      const isOk = res?.status === 200 || res?.value?.success;

      if (isOk) {
        notify.success("Draft published!");
      } else {
        const msg = res?.value?.message || "Failed to publish draft job";
        errorMessage.value = msg;
        notify.error(msg);
      }
    } catch {
      const msg = "Network error. Please try again.";
      errorMessage.value = msg;
      notify.error(msg);
    } finally {
      isUnDrafting.value = false;
    }
  });

  const handleUnDraft = $(async () => {
    if (!unDraftAction || isUnDrafting.value || isDeleting.value) return;

    if (
      shouldWarnTeamEmail({
        draft: false,
        scheduledDay: job.scheduled_day,
      })
    ) {
      isConfirmPublishOpen.value = true;
      return;
    }

    await submitUnDraft();
  });

  const submitDelete = $(async () => {
    if (isDeleting.value) return;
    isDeleting.value = true;
    errorMessage.value = "";
    notify.loading("Deleting scheduled job...");
    isConfirmDeleteOpen.value = false;
    onClose$();

    try {
      const res = await deleteAction.submit({ id: job.id });
      const isOk = res?.status === 200 || res?.value?.success;

      if (isOk) {
        notify.success("Job deleted successfully!");
      } else {
        const msg = res?.value?.message || "Failed to delete job";
        errorMessage.value = msg;
        notify.error(msg);
      }
    } catch {
      const msg = "Network error. Please try again.";
      errorMessage.value = msg;
      notify.error(msg);
    } finally {
      isDeleting.value = false;
    }
  });

  const handleDelete = $(async () => {
    if (isDeleting.value) return;

    if (
      shouldWarnTeamEmail({
        draft: job.draft,
        scheduledDay: job.scheduled_day,
      })
    ) {
      isConfirmDeleteOpen.value = true;
      return;
    }

    await submitDelete();
  });

  const isBusy = isDeleting.value || isUnDrafting.value;

  return (
    <>
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs overflow-y-auto">
        {/* Centers the combined ViewModal + CompletedDetailsCard group on lg screens when completed */}
        <div
          class={`relative max-w-2xl w-full my-auto transition-transform ${isCompleted ? "lg:-translate-x-[calc(10rem+0.5rem)]" : ""
            }`}
        >
          {/* Main View Modal Card */}
          <div class="bg-white rounded-3xl w-full p-8 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick$={onClose$}
              disabled={isBusy}
              class="absolute top-3.5 right-3.5 p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-slate-100 transition-all disabled:opacity-50 cursor-pointer"
              title="Close Modal"
            >
              <IconX class="w-5 h-5" />
            </button>

            {errorMessage.value && (
              <div class="mb-6 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                {errorMessage.value}
              </div>
            )}

            {/* Header with Name & Team Color/Schedule Badge */}
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100 pr-8">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Scheduled Job
                  </span>
                  {isDraft && (
                    <span class="inline-flex items-center px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                      Draft
                    </span>
                  )}
                </div>
                <div class="flex items-center gap-2.5 mt-0.5">
                  <h3 class={`text-2xl font-extrabold break-words ${isCompleted ? "line-through text-gray-400" : "text-gray-900"}`}>
                    {customerName}
                  </h3>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <div class="flex items-center gap-1.5 max-w-[220px] sm:max-w-[240px] min-w-0">
                  {assignedTeams.length > 0 ? (
                    assignedTeams.map((team) => (
                      <div
                        key={team.id}
                        class="relative flex min-w-0 flex-1 max-w-fit"
                        onMouseEnter$={(_, el) => {
                          const textEl = el.querySelector("[data-truncate-text]");
                          if (textEl && textEl.scrollWidth > textEl.clientWidth) {
                            truncatedTooltipId.value = team.id;
                          }
                        }}
                        onMouseLeave$={() => {
                          if (truncatedTooltipId.value === team.id) {
                            truncatedTooltipId.value = null;
                          }
                        }}
                      >
                        <span
                          class="inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-full text-white shadow-xs min-w-0 w-full"
                          style={{ backgroundColor: team.color }}
                        >
                          <span data-truncate-text class="truncate">
                            {team.name}
                          </span>
                        </span>

                        {truncatedTooltipId.value === team.id && (
                          <div
                            role="tooltip"
                            class="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-lg"
                          >
                            {team.name}
                            <div class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <span class="inline-flex items-center px-3 py-1 text-xs font-bold rounded-full bg-slate-200 text-slate-700 shadow-xs whitespace-nowrap">
                      Unassigned
                    </span>
                  )}
                </div>
                <span class="inline-flex items-center px-3 py-1 text-xs font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 shadow-xs whitespace-nowrap shrink-0">
                  {job.scheduled_day ? new Date(job.scheduled_day).toLocaleDateString() : "N/A"}
                </span>
              </div>
            </div>

            {isDraft && (
              <div class="mb-6 p-3.5 bg-amber-50 border border-amber-200/80 rounded-2xl flex items-center justify-between gap-3 flex-wrap">
                <p class="text-xs font-medium text-amber-900">
                  This job is currently saved as a draft. Publish it to mark it active. Warning: this cannot be undone and will alert team if done in current work week.
                </p>
                {unDraftAction && (
                  <button
                    type="button"
                    onClick$={handleUnDraft}
                    disabled={isBusy}
                    class="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isUnDrafting.value ? "Publishing..." : "Publish Draft"}
                  </button>
                )}
              </div>
            )}

            {/* Information Section */}
            <div class="mb-6">
              <h4 class="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                Job Details
              </h4>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/60 text-sm">
                <div>
                  <span class="block text-xs font-semibold text-gray-500 mb-0.5">Client Email</span>
                  <span class="text-gray-900 font-medium break-all">{job.email || "N/A"}</span>
                </div>
                <div>
                  <span class="block text-xs font-semibold text-gray-500 mb-0.5">Client Phone Number</span>
                  <span class="text-gray-900 font-medium">{job.phone_number || "N/A"}</span>
                </div>
                <div class="sm:col-span-2">
                  <span class="block text-xs font-semibold text-gray-500 mb-0.5">Service Address</span>
                  <span class="text-gray-900 font-medium break-words">{fullAddress}</span>
                </div>
                <div>
                  <span class="block text-xs font-semibold text-gray-500 mb-0.5">Job Payout</span>
                  <span class="text-gray-900 font-medium">
                    {job.job_payout != null
                      ? `$${Number(job.job_payout).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : "N/A"}
                  </span>
                </div>
              </div>
            </div>

            {/* Requested Services Section (Refactored Shared Component) */}
            <div class="mb-6">
              <ServicesList
                services={resolvedServices}
                title="Requested Services for This Job"
              />
            </div>

            {/* Client Submitted Notes Section */}
            <div class="mb-6">
              <h4 class="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                Client Submitted Notes
              </h4>
              <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
                {job.customer_submitted_notes ? (
                  <p class="text-sm text-gray-700 whitespace-pre-wrap break-words">
                    {job.customer_submitted_notes}
                  </p>
                ) : (
                  <p class="text-sm text-gray-400 italic whitespace-pre-wrap break-words">
                    Client submitted no notes.
                  </p>
                )}
              </div>
            </div>

            {/* Job Notes Section */}
            <div class="mb-6">
              <h4 class="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                Job Notes
              </h4>
              <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
                <p class="text-sm text-gray-700 whitespace-pre-wrap break-words">{job.notes || "N/A"}</p>
              </div>
            </div>

            {/* Footer Actions */}
            <div class="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between pt-4 border-t border-slate-100 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick$={onClose$}
                disabled={isBusy}
                class="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-gray-700 text-sm font-semibold rounded-xl transition-all cursor-pointer text-center"
              >
                Close
              </button>

              <div class="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full sm:w-auto">
                {!isDraft && !isCompleted && (
                  <button
                    type="button"
                    onClick$={() => (isMarkCompleteOpen.value = true)}
                    disabled={isBusy}
                    class="w-full sm:w-auto justify-center px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-bold rounded-xl shadow-sm ring-2 ring-green-500/20 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>✓ Mark Complete</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick$={() => {
                    onClose$();
                    onEdit$(job);
                  }}
                  disabled={isBusy}
                  class="w-full sm:w-auto justify-center px-4.5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold rounded-xl shadow-sm ring-2 ring-emerald-600/20 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <IconEdit class="w-4 h-4" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick$={handleDelete}
                  disabled={isBusy}
                  class="w-full sm:w-auto justify-center px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 text-sm font-semibold rounded-xl transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <IconTrash class="w-4 h-4" />
                  <span>{isDeleting.value ? "Deleting..." : "Delete Job"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right-Side Completed Details Card */}
          {isCompleted && (
            <div class="mt-4 lg:mt-0 lg:absolute lg:left-[calc(100%+1rem)] lg:top-0 lg:w-80 w-full pointer-events-auto">
              <CompletedDetailsCard job={job} />
            </div>
          )}
        </div>
      </div>

      {/* Mark Complete Sub-Modal */}
      {isMarkCompleteOpen.value && (
        <MarkCompleteModal
          job={job}
          updateCompletionAction={updateCompletionAction}
          onClose$={() => (isMarkCompleteOpen.value = false)}
          onSuccess$={() => {
            isMarkCompleteOpen.value = false;
            onClose$();
          }}
        />
      )}

      <EmailConfirmModal
        open={isConfirmPublishOpen.value}
        title="Publish Draft Job"
        message="This action will notify the corresponding team by email. Confirm?"
        confirmLabel="Publish Draft"
        loading={isUnDrafting.value}
        onCancel$={$(() => {
          isConfirmPublishOpen.value = false;
        })}
        onConfirm$={submitUnDraft}
      />

      <EmailConfirmModal
        open={isConfirmDeleteOpen.value}
        title="Delete Job"
        message="This action will notify the corresponding team by email. Confirm?"
        confirmLabel="Delete Job"
        variant="danger"
        loading={isDeleting.value}
        onCancel$={$(() => {
          isConfirmDeleteOpen.value = false;
        })}
        onConfirm$={submitDelete}
      />
    </>
  );
});