import { component$ } from "@builder.io/qwik";
import type { TeamMember } from "~/hooks/user-auth";

export interface TeamMembersCardProps {
  members: TeamMember[];
  teamName?: string | null;
}

export const TeamMembersCard = component$<TeamMembersCardProps>(
  ({ members, teamName }) => {
    const safeMembers = Array.isArray(members) ? members : [];

    return (
      <div class="w-full rounded-2xl bg-white p-4 sm:p-5">
        <div class="mb-3 flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            {teamName ? (
              <span class="shrink-0 px-3 py-1.5 bg-green-50 text-green-700 border border-green-200/80 rounded-full text-xs font-extrabold tracking-wide inline-block truncate">
                {teamName}
              </span>
            ) : (
              <span class="text-sm font-bold text-slate-600 truncate">
                Team
              </span>
            )}
            <span class="truncate text-xs sm:text-sm font-medium text-slate-500">
              Your Teammates
            </span>
          </div>
          <span class="text-xs font-semibold text-slate-500 tabular-nums">
            {safeMembers.length}
          </span>
        </div>

        {safeMembers.length === 0 ? (
          <p class="text-sm text-slate-500">
            No other teammates assigned to your team yet.
          </p>
        ) : (
          <ul class="divide-y divide-slate-100">
            {safeMembers.map((member) => (
              <li
                key={`${member.name}-${member.role}`}
                class="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0"
              >
                <span class="font-medium text-slate-600 truncate">
                  {member.name}
                </span>
                <span class="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                  {member.role}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
);