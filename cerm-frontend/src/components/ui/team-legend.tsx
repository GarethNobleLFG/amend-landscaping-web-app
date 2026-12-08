import { component$ } from "@builder.io/qwik";
import type { Team } from "~/hooks/teams-handling";

export interface TeamLegendProps {
  teams: Team[];
  class?: string;
}

export const TeamLegend = component$<TeamLegendProps>(({ teams, class: className = "" }) => {
  if (teams.length === 0) {
    return null;
  }

  return (
    <div class={`flex flex-wrap items-center gap-3 ${className}`.trim()}>
      {teams.map((team) => (
        <div key={team.id} class="flex items-center gap-1.5">
          <div
            class="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: team.team_color || "#E5E7EB" }}
          />
          <span class="text-xs font-semibold text-gray-700">{team.name}</span>
        </div>
      ))}
    </div>
  );
});