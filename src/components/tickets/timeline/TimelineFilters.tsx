import type { TimelineFilter } from "@/lib/timeline";

const FILTERS: { value: TimelineFilter; label: string }[] = [
  { value: "all", label: "Alles" },
  { value: "emails", label: "E-mails" },
  { value: "notes", label: "Notities" },
  { value: "mentions", label: "Vermeldingen" },
  { value: "activity", label: "Activiteit" },
];

interface TimelineFiltersProps {
  active: TimelineFilter;
  counts: Record<TimelineFilter, number>;
  onChange: (filter: TimelineFilter) => void;
}

/** Knoppen boven de tijdlijn om op soort te filteren, met het aantal items erachter. */
export function TimelineFilters({ active, counts, onChange }: TimelineFiltersProps) {
  return (
    <div className="ticket-timeline__filters" role="group" aria-label="Filter tijdlijn">
      {FILTERS.map((filter) => (
        <button
          key={filter.value}
          type="button"
          className="ticket-timeline__filter"
          aria-pressed={active === filter.value}
          onClick={() => onChange(filter.value)}
        >
          {filter.label}
          <span className="ticket-timeline__filter-count">{counts[filter.value]}</span>
        </button>
      ))}
    </div>
  );
}
