import { component$, useSignal, $ } from "@builder.io/qwik";
import { useUpdateJob } from "~/hooks/job-handling";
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
  completed?: boolean | null;
  notes?: string | null;
  customer_submitted_notes?: string | null;
  completed_notes?: string | null;
  services_requested?: Record<string, boolean> | string | null;
  [key: string]: any;
}

export interface DailyJobsCardProps {
  job: JobRecord;
  isTeamLead?: boolean;
}

function buildPayload(
  job: JobRecord,
  fields: {
    start_time?: string | null;
    end_time?: string | null;
    completed?: boolean;
    completed_notes?: string | null;
  }
) {
  return {
    id: Number(job.id),
    job_profile_id: job.job_profile_id ?? null,
    team_id: job.team_id ?? null,
    name: job.name ?? null,
    email: job.email ?? null,
    phone_number: job.phone_number ?? null,
    address: job.address ?? null,
    job_payout: job.job_payout ?? null,
    scheduled_day: String(job.scheduled_day).split("T")[0],
    start_time: fields.start_time ?? job.start_time ?? null,
    end_time: fields.end_time ?? job.end_time ?? null,
    completed: fields.completed ?? Boolean(job.completed),
    notes: job.notes ?? null,
    customer_submitted_notes: job.customer_submitted_notes ?? null,
    completed_notes: fields.completed_notes ?? job.completed_notes ?? null,
    services_requested: job.services_requested ?? null,
  };
}

export const DailyJobsCard = component$<DailyJobsCardProps>(({ job, isTeamLead = false }) => {
  const isExpanded = useSignal(false);
  const copied = useSignal(false);
  const isSubmitting = useSignal(false);
  const isCompleteModalOpen = useSignal(false);

  const localStartTime = useSignal<string | null>(job.start_time ?? null);
  const localEndTime = useSignal<string | null>(job.end_time ?? null);
  const localCompleted = useSignal<boolean>(Boolean(job.completed));
  const localCompletedNotes = useSignal<string | null>(job.completed_notes ?? null);

  const updateJobAction = useUpdateJob();
  const notify = useNotification();

  const isCommercial = Boolean(job.is_commercial);
  const isCompleted = localCompleted.value;
  const isJobRunning = Boolean(localStartTime.value && !isCompleted);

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

    if (!job.id || !job.scheduled_day) {
      console.warn("Missing required job fields to start job:", {
        id: job.id,
        scheduled_day: job.scheduled_day,
      });
      notify.error("Cannot start job: missing required job details.");
      return;
    }

    const now = new Date().toISOString();

    isSubmitting.value = true;
    notify.loading("Starting job...");
    try {
      const res = await updateJobAction.submit(
        buildPayload(job, {
          start_time: now,
          completed: false,
        })
      );

      if (res.status === 200 || res.value?.success) {
        localStartTime.value = now;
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

  const handleConfirmCompletion$ = $(async (notes: string) => {
    if (!job.id || !job.scheduled_day) return false;

    const now = new Date().toISOString();
    const trimmedNotes = notes.trim() || null;

    const res = await updateJobAction.submit(
      buildPayload(job, {
        start_time: localStartTime.value ?? now,
        end_time: now,
        completed: true,
        completed_notes: trimmedNotes,
      })
    );

    const isOk = res.status === 200 || res.value?.success;
    if (isOk) {
      localEndTime.value = now;
      localCompleted.value = true;
      localCompletedNotes.value = trimmedNotes;
      return true;
    }
    return false;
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