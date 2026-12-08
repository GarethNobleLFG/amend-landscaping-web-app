import { component$, useSignal, $ } from "@builder.io/qwik";
import { useSetStartTime, completeTeamJobWithImages } from "~/hooks/job-handling";
import { useNotification } from "~/components/ui/notification-toast";
import { CardHeader } from "./card-header";
import { CardDetails } from "./card-details";
import { CompleteJobModal } from "./complete-job-modal";
import { parseServices } from "~/utils/service-utils";

export interface JobRecord {
  id?: number | string | null;
  job_profile_id?: number | null;
  team_id?: number | null;
  name?: string | null;
  email?: string | null;
  phone_number?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  is_commercial?: boolean | null;
  description?: string | null;
  job_payout?: number | null;
  scheduled_day?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  notes?: string | null;
  customer_submitted_notes?: string | null;
  completed_notes?: string | null;
  completion_images?: string[] | null;
  services_requested?: Record<string, boolean> | string | null;
  [key: string]: any;
}

export interface DailyJobsCardProps {
  job: JobRecord;
  isTeamLead?: boolean;
}

export const DailyJobsCard = component$<DailyJobsCardProps>(({ job, isTeamLead = false }) => {
  const isExpanded = useSignal(false);
  const copied = useSignal(false);
  const isSubmitting = useSignal(false);
  const isCompleteModalOpen = useSignal(false);

  const localStartTime = useSignal<string | null>(job.start_time ?? null);
  const localEndTime = useSignal<string | null>(job.end_time ?? null);
  const localCompletedNotes = useSignal<string | null>(job.completed_notes ?? null);
  const localCompletionImages = useSignal<string[] | null>(job.completion_images ?? null);

  const setStartTimeAction = useSetStartTime();
  const notify = useNotification();

  const isCommercial = Boolean(job.is_commercial);
  const isCompleted = Boolean(localEndTime.value);
  const isJobRunning = Boolean(localStartTime.value && !localEndTime.value);

  const getDurationString = (start?: string | null, end?: string | null) => {
    if (!start || !end) return null;
    const diffMs = new Date(end).getTime() - new Date(start).getTime();
    if (isNaN(diffMs) || diffMs < 0) return null;

    const diffMins = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;

    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  const durationStr = getDurationString(localStartTime.value, localEndTime.value);

  const getFullAddress = (j: JobRecord) => {
    return [j.address, j.city, j.state, j.zip]
      .filter((v): v is string => Boolean(v && typeof v === "string" && v.trim() !== ""))
      .join(", ");
  };

  const fullAddress = getFullAddress(job);

  const copyAddress$ = $(async (e: Event) => {
    e.stopPropagation();
    if (!fullAddress) return;
    try {
      await navigator.clipboard.writeText(fullAddress);
      copied.value = true;
      setTimeout(() => (copied.value = false), 2000);
    } catch (err) {
      console.error("Failed to copy address:", err);
    }
  });

  const handleStartJob$ = $(async (e: Event) => {
    e.stopPropagation();
    if (isSubmitting.value) return;

    if (!job.id) {
      notify.error("Cannot start job: missing job ID.");
      return;
    }

    const now = new Date().toISOString();

    isSubmitting.value = true;
    notify.loading("Starting job...");
    try {
      const res = await setStartTimeAction.submit({
        id: Number(job.id),
        start_time: now,
      });

      if (res.status === 200 || res.value?.success) {
        localStartTime.value = res.value?.start_time ?? now;
        localEndTime.value = null;
        notify.success("Job started!");
      } else {
        notify.error(res.value?.message || "Failed to start job.");
      }
    } catch (err) {
      console.error("Error starting job:", err);
      notify.error("An unexpected error occurred while starting the job.");
    } finally {
      isSubmitting.value = false;
    }
  });

  const handleOpenCompleteModal$ = $(async (e: Event) => {
    e.stopPropagation();
    isCompleteModalOpen.value = true;
  });

  const handleConfirmCompletion$ = $(async (notes: string, files: File[]) => {
    if (!job.id) return false;

    const now = new Date().toISOString();
    const trimmedNotes = notes.trim() || null;

    const payload = await completeTeamJobWithImages({
      id: Number(job.id),
      endTime: now,
      completedNotes: trimmedNotes,
      files,
    });

    if (payload?.success) {
      const resolvedEndTime = payload.end_time ?? now;
      if (!localStartTime.value) {
        localStartTime.value = resolvedEndTime;
      }
      localEndTime.value = resolvedEndTime;
      localCompletedNotes.value = trimmedNotes;
      if (Array.isArray(payload.completion_images)) {
        localCompletionImages.value = payload.completion_images;
      }
      return { status: 200, value: payload };
    }

    return {
      status: 400,
      value: payload ?? { message: "Failed to complete job." },
    };
  });

  const resolvedServices = parseServices(job.services_requested);

  return (
    <>
      <div class={`w-full bg-white rounded-xl overflow-hidden border-0 shadow-none transition-opacity ${isCompleted ? "opacity-75" : ""}`}>
        <CardHeader
          title={job.name || "Unnamed Job"}
          isCompleted={isCompleted}
          isJobRunning={isJobRunning}
          durationStr={durationStr}
          fullAddress={fullAddress}
          isExpanded={isExpanded}
          copied={copied}
          isTeamLead={isTeamLead}
          hasStartTime={Boolean(localStartTime.value)}
          isSubmitting={isSubmitting}
          onCopyAddress$={copyAddress$}
          onStartJob$={handleStartJob$}
          onEndJob$={handleOpenCompleteModal$}
        />

        {isExpanded.value && (
          <CardDetails
            startTime={localStartTime.value}
            endTime={localEndTime.value}
            isCommercial={isCommercial}
            email={job.email}
            phoneNumber={job.phone_number}
            services={resolvedServices}
            jobNotes={job.notes}
            clientNotes={job.customer_submitted_notes ?? job.description}
          />
        )}
      </div>

      {/* Completion Modal */}
      {isCompleteModalOpen.value && (
        <CompleteJobModal
          jobTitle={job.name || "Unnamed Job"}
          onClose$={() => (isCompleteModalOpen.value = false)}
          onConfirm$={handleConfirmCompletion$}
        />
      )}
    </>
  );
});