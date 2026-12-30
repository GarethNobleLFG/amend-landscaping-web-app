import { component$, type QRL } from "@builder.io/qwik";

interface PaginationBarProps {
  start: number;
  end: number;
  total: number;
  noun?: string;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev$: QRL<() => void>;
  onNext$: QRL<() => void>;
}

export const PaginationBar = component$<PaginationBarProps>((props) => {
  if (props.total <= 0) return null;

  const label = props.noun
    ? `Showing ${props.start}–${props.end} of ${props.total} matching ${
        props.total === 1 ? props.noun : `${props.noun}s`
      }`
    : `Showing ${props.start}–${props.end} of ${props.total}`;

  return (
    <div class="flex items-center justify-between pt-2 text-sm text-gray-600">
      <span>{label}</span>
      <div class="flex items-center gap-2">
        <button
          disabled={!props.hasPrev}
          onClick$={props.onPrev$}
          class="px-4 py-2 rounded-full bg-slate-200/80 hover:bg-slate-300 text-gray-900 font-medium disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          Previous
        </button>
        <button
          disabled={!props.hasNext}
          onClick$={props.onNext$}
          class="px-4 py-2 rounded-full bg-slate-200/80 hover:bg-slate-300 text-gray-900 font-medium disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
});