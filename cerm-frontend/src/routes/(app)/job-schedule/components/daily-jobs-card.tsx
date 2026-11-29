import { component$, useSignal, $ } from "@builder.io/qwik";
import { useUpdateJob } from "~/hooks/job-handling";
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
      return;
    }

    const dayStr = job.scheduled_day;
    const cleanDay = dayStr.split("T")[0];
    const nowIso = new Date().toISOString();

    isSubmitting.value = true;
    try {
      const res = await updateJobAction.submit({
        id: Number(job.id),
        job_profile_id: job.job_profile_id != null ? Number(job.job_profile_id) : null,
        team_id: job.team_id ? Number(job.team_id) : null,
        scheduled_day: cleanDay,
        start_time: nowIso,
        end_time: localEndTime.value ?? null,
        completed: false,
        notes: job.notes ?? null,
      });

      if (res.status === 200 || res.value?.success) {
        localStartTime.value = nowIso;
      }
    } catch (err) {
      console.error("Error starting job:", err);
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

    const dayStr = job.scheduled_day;
    const cleanDay = dayStr.split("T")[0];
    const nowIso = new Date().toISOString();

    const res = await updateJobAction.submit({
      id: Number(job.id),
      job_profile_id: job.job_profile_id != null ? Number(job.job_profile_id) : null,
      team_id: job.team_id ? Number(job.team_id) : null,
      scheduled_day: cleanDay,
      start_time: localStartTime.value ?? nowIso,
      end_time: nowIso,
      completed: true,
      notes: job.notes ?? null,
      completed_notes: notes || null,
    });

    const isOk = res.status === 200 || res.value?.success;
    if (isOk) {
      localEndTime.value = nowIso;
      localCompleted.value = true;
      localCompletedNotes.value = notes || null;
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