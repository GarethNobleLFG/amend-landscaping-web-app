import { component$ } from "@builder.io/qwik";

export const IconPlus = component$((props: { class?: string }) => (
  <svg class={props.class || "w-5 h-5"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
));

export const IconTrash = component$((props: { class?: string }) => (
  <svg class={props.class || "w-4 h-4"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
));

export const IconEdit = component$((props: { class?: string }) => (
  <svg class={props.class || "w-4 h-4"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
));

export const IconX = component$((props: { class?: string }) => (
  <svg class={props.class || "w-5 h-5"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
));

export const IconLogOut = component$((props: { class?: string }) => (
  <svg class={props.class || "w-6 h-6"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>
  </svg>
));

export const IconIntake = component$((props: { class?: string }) => (
  <svg class={props.class || "w-6 h-6"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <path d="M12 17V3" />
    <path d="m6 11 6 6 6-6" />
    <path d="M19 21H5" />
  </svg>
));

export const IconSend = component$((props: { class?: string }) => (
  <svg class={props.class || "w-6 h-6"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <line x1="22" x2="11" y1="2" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
));

export const IconBell = component$((props: { class?: string }) => (
  <svg class={props.class || "w-6 h-6"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
  </svg>
));

export const IconDashboard = component$((props: { class?: string }) => (
  <svg class={props.class || "w-6 h-6"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="10" rx="1"/><rect width="7" height="5" x="3" y="14" rx="1"/>
  </svg>
));

export const IconChecklist = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-4 h-4"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="M11 6h9" />
    <path d="M11 12h9" />
    <path d="M11 18h9" />
    <path d="M3 6l2 2 4-4" />
    <path d="M3 12l2 2 4-4" />
    <path d="M3 18l2 2 4-4" />
  </svg>
));

export const IconUsers = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-6 h-6"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
));

export const IconTeams = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-6 h-6"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
));

export const IconDotsVertical = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-6 h-6"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <circle cx="12" cy="12" r="1" />
    <circle cx="12" cy="5" r="1" />
    <circle cx="12" cy="19" r="1" />
  </svg>
));

export const IconEye = component$((props: { class?: string }) => (
  <svg class={props.class || "w-4 h-4"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
));

export const IconPencil = component$((props: { class?: string }) => (
  <svg class={props.class || "w-4 h-4"} fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
  </svg>
));

export const IconCalendar = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-6 h-6"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
));

export const IconHistory = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-4 h-4"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    viewBox="0 0 24 24"
  >
    <path stroke-linecap="round" stroke-linejoin="round" d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path stroke-linecap="round" stroke-linejoin="round" d="M3 3v5h5" />
    <path stroke-linecap="round" stroke-linejoin="round" d="M12 7v5l4 2" />
  </svg>
));

export const IconLeaf = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-5 h-5"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
  </svg>
));

export const IconSnowflake = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-5 h-5"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <line x1="12" y1="2" x2="12" y2="22" />
    <path d="m8 6 4 4 4-4" />
    <path d="m8 18 4-4 4 4" />
    <line x1="3.34" y1="7" x2="20.66" y2="17" />
    <path d="m4.5 12.5 5.2-.5-1.7-5" />
    <path d="m19.5 11.5-5.2.5 1.7 5" />
    <line x1="20.66" y1="7" x2="3.34" y2="17" />
    <path d="m16 7-1.7 5 5.2.5" />
    <path d="m8 17 1.7-5-5.2-.5" />
  </svg>
));

export const IconLawnMower = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-6 h-6"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    {/* Angled push handle + grip */}
    <path d="M21 4.5h-2.2a1.5 1.5 0 0 0-1.4 1l-3.4 8.2" />
    {/* Engine housing */}
    <path d="M8.5 13.5v-2a1.5 1.5 0 0 1 1.5-1.5h2.5a1.5 1.5 0 0 1 1.5 1.5v2" />
    {/* Rounded mower deck */}
    <path d="M4.5 16.5v-1a2 2 0 0 1 2-2h10.2a1.8 1.8 0 0 1 1.8 1.8v1.2H4.5Z" />
    {/* Rear wheel (larger) & front wheel */}
    <circle cx="16.2" cy="17.8" r="2.7" class="fill-white" />
    <circle cx="7.4" cy="18.3" r="2" class="fill-white" />
    {/* Side discharge chute */}
    <path d="M4.5 14.8H2.8l-.8 1.7" />
  </svg>
));

export const IconBushTrim = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-5 h-5"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle cx="6.5" cy="6.5" r="2.75" />
    <circle cx="6.5" cy="17.5" r="2.75" />
    <path d="M8.9 8.9 20 20" />
    <path d="M8.9 15.1 14 10" />
    <path d="M20 4 15.6 8.4" />
    <circle cx="12.5" cy="12" r="0.75" fill="currentColor" stroke="none" />
  </svg>
));

export const IconJunkRemoval = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-5 h-5"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M6 6l1 14h10l1-14" />
    <path d="M10 11v5" />
    <path d="M14 11v5" />
  </svg>
));

export const IconWeedRemoval = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-5 h-5"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="M12 21V9" />
    <path d="M12 13c-3 0-5-2-5-5 3 0 5 2 5 5Z" />
    <path d="M12 11c3 0 5-2 5-5-3 0-5 2-5 5Z" />
    <path d="m9 21 3-2 3 2" />
  </svg>
));

export const IconServiceDefault = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-5 h-5"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
    <line x1="7" y1="7" x2="7.01" y2="7" />
  </svg>
));

export const IconShovel = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-5 h-5"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    {/* D-grip handle */}
    <path d="M17.5 3.5 20.5 6.5" />
    <path d="M16 5l3 3" />
    {/* Shaft */}
    <path d="m18.2 5.8-8.7 8.7" />
    {/* Spade blade */}
    <path d="M11.2 12.8 6.5 14l-2 5.5L9 24l5.5-2 1.2-4.7Z" transform="translate(0 -4.5)" />
  </svg>
));

export const IconSeasonalCleanup = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-5 h-5"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    {/* Center split divider */}
    <line x1="12" y1="2" x2="12" y2="22" />

    {/* Left half: sun + rays */}
    <path d="M12 6.5a5.5 5.5 0 0 0 0 11" />
    <path d="M12 3.5V2" />
    <path d="M12 22v-1.5" />
    <path d="M5.2 5.2 4 4" />
    <path d="M5.2 18.8 4 20" />
    <path d="M2.5 12H4" />

    {/* Right half: cloud silhouette */}
    <path d="M12 10.5h5.2a3.3 3.3 0 0 1 .4 6.57H12" />
    <path d="M13.5 10.5A3.6 3.6 0 0 1 17 8.2a3.6 3.6 0 0 1 2.2 2.3" />
  </svg>
));

export const IconCopy = component$((props: { class?: string }) => (
  <svg
    class={props.class || "w-4 h-4"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    viewBox="0 0 24 24"
  >
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
));
