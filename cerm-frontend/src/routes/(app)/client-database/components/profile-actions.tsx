import { component$, type QRL, type Signal } from "@builder.io/qwik";

export type SortOptionValue =
  | "last_serviced:desc"
  | "last_serviced:asc"
  | "name:asc"
  | "name:desc";

interface ProfileActionsProps {
  activeTab: "residential" | "commercial";
  onTabChange$: QRL<(tab: "residential" | "commercial") => void>;
  sortValue: SortOptionValue;
  sortDisabled: boolean;
  onSortChange$: QRL<(value: string) => void>;
  searchQuery: Signal<string>;
  onSearchInput$: QRL<() => void>;
  onCreateClick$: QRL<() => void>;
}

export const ProfileActions = component$<ProfileActionsProps>((props) => (
  <div class="flex flex-col items-center gap-4">
    {/* Commercial / Non-Commercial Tab Switcher */}
    <div class="w-full sm:w-auto flex bg-slate-200/80 p-1 rounded-2xl sm:rounded-full text-xs font-bold text-gray-600">
      {(["residential", "commercial"] as const).map((tab) => (
        <button
          key={tab}
          onClick$={() => props.onTabChange$(tab)}
          class={`flex-1 sm:flex-initial px-4 sm:px-5 py-2.5 sm:py-2 rounded-xl sm:rounded-full transition-all text-center capitalize ${
            props.activeTab === tab
              ? "bg-white text-gray-900 shadow-sm"
              : "hover:text-gray-900"
          }`}
        >
          {tab}
        </button>
      ))}
    </div>

    {/* Sort (Left) + Search (Center) + Create (Right) */}
    <div class="flex flex-col sm:flex-row items-center justify-center gap-3 w-full relative">
      <div class="relative w-full sm:w-auto sm:absolute sm:left-0 sm:bottom-0 flex items-center">
        <label for="profile-sort" class="sr-only">
          Sort job profiles
        </label>
        <select
          id="profile-sort"
          value={props.sortValue}
          disabled={props.sortDisabled}
          onChange$={(e) => props.onSortChange$((e.target as HTMLSelectElement).value)}
          class="w-full sm:w-auto appearance-none bg-transparent hover:text-gray-900 text-gray-700 font-semibold text-xs pl-1 pr-6 pt-1.5 pb-2.5 rounded-lg transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
        >
          <option value="last_serviced:desc">Last Serviced (Newest)</option>
          <option value="last_serviced:asc">Last Serviced (Oldest)</option>
          <option value="name:asc">Name (A–Z)</option>
          <option value="name:desc">Name (Z–A)</option>
        </select>
        <svg
          class="w-3.5 h-3.5 text-gray-500 pointer-events-none absolute right-1 bottom-[11px]"
          fill="none"
          stroke="currentColor"
          stroke-width="2.25"
          stroke-linecap="round"
          stroke-linejoin="round"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>

      <div class="relative flex items-center bg-slate-300/80 hover:bg-slate-300 rounded-full px-5 py-3.5 w-full sm:w-80 md:w-96 focus-within:sm:w-full max-w-lg transition-all duration-300 ease-in-out">
        <svg class="w-5 h-5 text-gray-600 mr-3.5 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="text"
          placeholder="Search job profiles"
          value={props.searchQuery.value}
          onInput$={(e) => {
            props.searchQuery.value = (e.target as HTMLInputElement).value;
            props.onSearchInput$();
          }}
          class="w-full bg-transparent text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none"
        />
      </div>

      <button
        onClick$={props.onCreateClick$}
        class="w-full sm:w-auto sm:absolute sm:right-0 bg-slate-300/80 hover:bg-slate-300 text-gray-900 font-medium text-sm px-5 py-3.5 rounded-full transition-all duration-300 ease-in-out flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
      >
        <span>+ Create Profile</span>
      </button>
    </div>
  </div>
));