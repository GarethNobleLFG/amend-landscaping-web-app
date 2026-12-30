import { component$, useSignal, useVisibleTask$, $ } from "@builder.io/qwik";
import { DocumentHead, useLocation, useNavigate } from "@builder.io/qwik-city";
import {
  useApprovedProfiles,
  useCreateJobProfile,
  useCreateCopyJobProfile,
  useUpdateInProfileManagement,
  useDeleteJobProfile,
  useGetJobProfileHistory,
  searchApprovedProfiles,
  type JobProfile,
  type PaginatedApprovedJobProfilesResponse,
} from "../../../hooks/job-profile-handling";
import type { Job } from "~/hooks/job-handling";
import { useAmendServices } from "../../../hooks/amend-api-handling";
import { useNotification } from "~/components/ui/notification-toast";
import { ProfileActions, type SortOptionValue } from "./components/profile-actions";
import { PaginationBar } from "./components/pagination-bar";
import { JobCard } from "./components/job-card";
import { ViewModal } from "./components/view-modal";
import { EditModal } from "./components/edit-modal";
import { CreateModal } from "./components/create-modal";
import { DeleteModal } from "../../../components/ui/delete-modal";
import { JobHistoryModal } from "./components/job-history-modal";

export {
  useApprovedProfiles,
  useCreateJobProfile,
  useCreateCopyJobProfile,
  useUpdateInProfileManagement,
  useDeleteJobProfile,
  useGetJobProfileHistory,
  useAmendServices,
};

export default component$(() => {
  const loc = useLocation();
  const nav = useNavigate();
  const profilesSignal = useApprovedProfiles();
  const servicesSignal = useAmendServices();
  const createAction = useCreateJobProfile();
  const createCopyAction = useCreateCopyJobProfile();
  const updateProfileManagementAction = useUpdateInProfileManagement();
  const deleteAction = useDeleteJobProfile();
  const getHistoryAction = useGetJobProfileHistory();
  const notify = useNotification();

  const selectedProfile = useSignal<JobProfile | null>(null);
  const activeModal = useSignal<"view" | "edit" | "delete" | "create" | "history" | null>(null);
  const editFormData = useSignal<Partial<JobProfile>>({});
  const createFormData = useSignal<Partial<JobProfile>>({});

  // Job history state
  const jobHistory = useSignal<Job[]>([]);
  const isLoadingHistory = useSignal(false);
  const historyError = useSignal<string | null>(null);

  // Tab state: 'residential' (non-commercial) vs 'commercial'
  const activeTab = useSignal<"residential" | "commercial">("residential");

  // Search state
  const searchQuery = useSignal("");
  const searchResults = useSignal<PaginatedApprovedJobProfilesResponse | null>(null);
  const isSearching = useSignal(false);
  const searchError = useSignal("");
  const searchLimit = useSignal(20);
  const searchOffset = useSignal(0);

  const runSearch = $(async (q: string, tab: "residential" | "commercial", limit: number, offset: number) => {
    const trimmed = q.trim();
    if (!trimmed) {
      searchResults.value = null;
      searchError.value = "";
      isSearching.value = false;
      return;
    }

    isSearching.value = true;
    searchError.value = "";
    try {
      searchResults.value = await searchApprovedProfiles({
        q: trimmed,
        type: tab,
        limit,
        offset,
      });
    } catch (err: any) {
      searchError.value = err?.message || "Failed to search profiles";
    } finally {
      isSearching.value = false;
    }
  });

  useVisibleTask$(({ track, cleanup }) => {
    const q = track(() => searchQuery.value).trim();
    const tab = track(() => activeTab.value);
    const limit = track(() => searchLimit.value);
    const offset = track(() => searchOffset.value);

    if (!q) {
      searchResults.value = null;
      searchError.value = "";
      isSearching.value = false;
      return;
    }

    let cancelled = false;
    isSearching.value = true;

    const timer = setTimeout(async () => {
      try {
        const res = await searchApprovedProfiles({ q, type: tab, limit, offset });
        if (!cancelled) {
          searchResults.value = res;
          searchError.value = "";
        }
      } catch (err: any) {
        if (!cancelled) {
          searchError.value = err?.message || "Failed to search profiles";
        }
      } finally {
        if (!cancelled) {
          isSearching.value = false;
        }
      }
    }, 200);

    cleanup(() => {
      cancelled = true;
      clearTimeout(timer);
    });
  });

  const handleTabChange = $((nextTab: "residential" | "commercial") => {
    activeTab.value = nextTab;
    searchOffset.value = 0;
  });

  const openCreateModal = $(() => {
    createFormData.value = { approved: true };
    activeModal.value = "create";
  });

  const openViewModal = $((profile: JobProfile) => {
    selectedProfile.value = profile;
    activeModal.value = "view";
  });

  const openEditModal = $((profile: JobProfile) => {
    selectedProfile.value = profile;
    editFormData.value = { ...profile };
    activeModal.value = "edit";
  });

  const openDeleteModal = $((profile: JobProfile) => {
    selectedProfile.value = profile;
    activeModal.value = "delete";
  });

  const openHistoryModal = $(async (profile: JobProfile) => {
    selectedProfile.value = profile;
    jobHistory.value = [];
    historyError.value = null;
    isLoadingHistory.value = true;
    activeModal.value = "history";

    try {
      const res = await getHistoryAction.submit({ id: profile.id });
      if (res?.value?.success && Array.isArray(res.value.history)) {
        jobHistory.value = res.value.history as Job[];
      } else {
        historyError.value = res?.value?.message || "Failed to load job history.";
      }
    } catch (err) {
      console.error(err);
      historyError.value = "An unexpected error occurred while loading job history.";
    } finally {
      isLoadingHistory.value = false;
    }
  });

  const closeModal = $(() => {
    activeModal.value = null;
    selectedProfile.value = null;
    jobHistory.value = [];
    historyError.value = null;
    isLoadingHistory.value = false;
  });

  const handleCreateSubmit = $(async () => {
    const payload = {
      ...createFormData.value,
      approved: true,
    };
    const res = await createAction.submit(payload as any);
    return res;
  });

  const handleCopyProfile = $(async (profile: JobProfile) => {
    notify.loading(`Copying ${profile.name}...`);

    try {
      const res = await createCopyAction.submit({
        name: profile.name,
        email: profile.email ?? "",
        phone_number: profile.phone_number ?? "",
        address: profile.address,
        city: profile.city,
        state: profile.state,
        zip: profile.zip,
        active: profile.active,
        approved: true,
        is_commercial: Boolean(profile.is_commercial),
        services_requested: profile.services_requested,
        referral_info: profile.referral_info ?? undefined,
        description: profile.description ?? undefined,
        admin_notes: profile.admin_notes ?? undefined,
        job_payout: profile.job_payout ?? undefined,
        schedule: profile.schedule ?? undefined,
      });

      const isOk = res?.status === 200 || res?.status === 201 || res?.value?.success;

      if (isOk) {
        notify.success("Client profile copied successfully!");
        if (searchQuery.value.trim()) {
          await runSearch(searchQuery.value, activeTab.value, searchLimit.value, searchOffset.value);
        } else {
          nav(`${loc.url.pathname}${loc.url.search}`, {
            replaceState: true,
            forceReload: true,
          });
        }
      } else {
        notify.error(res?.value?.message || "Failed to copy client profile.");
      }
    } catch (err) {
      console.error(err);
      notify.error("An unexpected error occurred while copying the profile.");
    }
  });

  const handleEditSubmit = $(async () => {
    if (!editFormData.value.id) return { status: 400, success: false };
    const res = await updateProfileManagementAction.submit({
      id: editFormData.value.id,
      name: editFormData.value.name ?? "",
      phone_number: editFormData.value.phone_number ?? "",
      email: editFormData.value.email ?? "",
      address: editFormData.value.address ?? "",
      city: editFormData.value.city ?? "",
      state: editFormData.value.state ?? "",
      zip: editFormData.value.zip ?? "",
      schedule: editFormData.value.schedule ?? null,
      job_payout: editFormData.value.job_payout ?? null,
      services_requested: editFormData.value.services_requested,
      admin_notes: editFormData.value.admin_notes ?? null,
      is_commercial: Boolean(editFormData.value.is_commercial),
      active: editFormData.value.active ?? true,
    });
    return res;
  });

  const handleDeleteConfirm = $(async () => {
    if (!selectedProfile.value?.id) return;

    const profileId = selectedProfile.value.id;

    notify.loading("Deleting client profile...");
    closeModal();

    try {
      const res = await deleteAction.submit({ id: profileId });
      const isOk = res?.status === 200 || res?.value?.success;

      if (isOk) {
        notify.success("Client profile deleted successfully!");
        if (searchQuery.value.trim()) {
          await runSearch(searchQuery.value, activeTab.value, searchLimit.value, searchOffset.value);
        }
      } else {
        notify.error(res?.value?.message || "Failed to delete client profile.");
      }
    } catch (err) {
      console.error(err);
      notify.error("An unexpected error occurred while deleting the profile.");
    }
  });

  // Default loader state (URL query pagination + sorting)
  const paginated = profilesSignal.value;
  const entries = paginated?.items || [];
  const totalCount = paginated?.totalCount ?? 0;
  const limit = paginated?.limit ?? 20;
  const offset = paginated?.offset ?? 0;
  const activeSortValue: SortOptionValue = `${paginated?.sortBy ?? "last_serviced"}:${paginated?.sortOrder ?? "desc"
    }` as SortOptionValue;

  const availableServices = servicesSignal.value || [];
  const isSearchActive = searchQuery.value.trim().length > 0;

  // 1. Filter default paginated entries by Commercial / Non-Commercial tab selection
  const tabFilteredEntries = entries.filter(({ profile }) => {
    if (activeTab.value === "commercial") {
      return Boolean(profile.is_commercial);
    }
    return !profile.is_commercial;
  });

  // 2. Choose search results when searching, otherwise tab-filtered loader items
  const searchItems = searchResults.value?.items ?? [];
  const displayedEntries = isSearchActive ? searchItems : tabFilteredEntries;

  // URL pagination & sort helpers (default browse mode)
  const goToOffset = $((nextOffset: number) => {
    const safeOffset = Math.max(0, nextOffset);
    const params = new URLSearchParams(loc.url.searchParams);
    params.set("limit", String(limit));
    params.set("offset", String(safeOffset));
    nav(`${loc.url.pathname}?${params.toString()}`);
  });

  const handleSortChange = $((value: string) => {
    const [sortBy, sortOrder] = value.split(":");
    const params = new URLSearchParams(loc.url.searchParams);
    params.set("limit", String(limit));
    params.set("offset", "0");
    params.set("sort_by", sortBy || "last_serviced");
    params.set("sort_order", sortOrder || "desc");
    nav(`${loc.url.pathname}?${params.toString()}`);
  });

  const hasPrev = offset > 0;
  const hasNext = offset + limit < totalCount;
  const showingStart = totalCount === 0 ? 0 : offset + 1;
  const showingEnd = Math.min(offset + entries.length, totalCount);

  // Search pagination helpers (independent of URL query params)
  const searchTotal = searchResults.value?.total_count ?? 0;
  const currentSearchLimit = searchLimit.value;
  const currentSearchOffset = searchOffset.value;
  const searchHasPrev = currentSearchOffset > 0;
  const searchHasNext = currentSearchOffset + currentSearchLimit < searchTotal;
  const searchStart = searchTotal === 0 ? 0 : currentSearchOffset + 1;
  const searchEnd = Math.min(currentSearchOffset + searchItems.length, searchTotal);

  return (
    <div class="space-y-6">
      <ProfileActions
        activeTab={activeTab.value}
        onTabChange$={handleTabChange}
        sortValue={activeSortValue}
        sortDisabled={isSearchActive}
        onSortChange$={handleSortChange}
        searchQuery={searchQuery}
        onSearchInput$={() => {
          searchOffset.value = 0;
        }}
        onCreateClick$={openCreateModal}
      />

      {/* Grid Display Container: Flows naturally with page scroll */}
      <div class="w-full pb-4 space-y-3">
        {searchError.value ? (
          <div class="text-sm text-red-600 py-12 text-center bg-red-50/50 rounded-2xl border border-red-100">
            {searchError.value}
          </div>
        ) : isSearching.value ? (
          <div class="text-sm text-gray-500 italic py-12 text-center bg-slate-50/50 rounded-2xl border border-slate-100">
            Searching job profiles...
          </div>
        ) : displayedEntries.length === 0 ? (
          <div class="text-sm text-gray-500 italic py-12 text-center bg-slate-50/50 rounded-2xl border border-slate-100">
            No job profiles found
          </div>
        ) : (
          displayedEntries.map(({ profile, days_since_last_job, has_no_jobs }) => (
            <JobCard
              key={profile.id}
              profile={profile}
              daysSinceLastJob={days_since_last_job}
              hasNoJobs={has_no_jobs}
              onView$={openViewModal}
              onEdit$={openEditModal}
              onCopy$={handleCopyProfile}
              onDelete$={openDeleteModal}
              onHistory$={openHistoryModal}
            />
          ))
        )}
      </div>

      {!isSearchActive && (
        <PaginationBar
          start={showingStart}
          end={showingEnd}
          total={totalCount}
          hasPrev={hasPrev}
          hasNext={hasNext}
          onPrev$={() => goToOffset(offset - limit)}
          onNext$={() => goToOffset(offset + limit)}
        />
      )}

      {isSearchActive && !isSearching.value && (
        <PaginationBar
          start={searchStart}
          end={searchEnd}
          total={searchTotal}
          noun="profile"
          hasPrev={searchHasPrev}
          hasNext={searchHasNext}
          onPrev$={() => (searchOffset.value = Math.max(0, currentSearchOffset - currentSearchLimit))}
          onNext$={() => (searchOffset.value = currentSearchOffset + currentSearchLimit)}
        />
      )}

      {/* Modals */}
      {activeModal.value === "create" && (
        <CreateModal
          formData={createFormData}
          availableServices={availableServices}
          onClose$={closeModal}
          onSubmit$={handleCreateSubmit}
        />
      )}

      {activeModal.value === "view" && selectedProfile.value && (
        <ViewModal profile={selectedProfile.value} onClose$={closeModal} />
      )}

      {activeModal.value === "edit" && selectedProfile.value && (
        <EditModal
          formData={editFormData}
          availableServices={availableServices}
          onClose$={closeModal}
          onSubmit$={handleEditSubmit}
        />
      )}

      {activeModal.value === "delete" && selectedProfile.value && (
        <DeleteModal
          profile={selectedProfile.value}
          text="Delete Profile"
          onClose$={closeModal}
          onConfirm$={handleDeleteConfirm}
        />
      )}

      {activeModal.value === "history" && selectedProfile.value && (
        <JobHistoryModal
          profile={selectedProfile.value}
          history={jobHistory.value}
          isLoading={isLoadingHistory.value}
          errorMessage={historyError.value}
          onClose$={closeModal}
        />
      )}
    </div>
  );
});

export const head: DocumentHead = {
  title: "Job Profiles | Amend Portal",
  meta: [
    {
      name: "description",
      content: "Job Profiles",
    },
  ],
};