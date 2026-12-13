import { component$ } from "@builder.io/qwik";

export interface PlaceholderProps {
  header?: string;
  subHeader?: string;
}

export const Placeholder = component$<PlaceholderProps>(
  ({
    header = "Awaiting Team Assignment",
    subHeader = "You need to be assigned a team before accessing this page.",
  }) => {
    return (
      <div class="p-6 sm:p-8 bg-white rounded-2xl text-center space-y-2">
        <h2 class="text-lg font-extrabold text-slate-900">{header}</h2>
        <p class="text-sm text-slate-600">{subHeader}</p>
      </div>
    );
  }
);