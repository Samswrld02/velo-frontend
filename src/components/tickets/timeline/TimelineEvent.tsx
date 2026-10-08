import type { TicketActivity } from "@/api/types";
import { describeActivity, formatTime } from "@/lib/timeline";

/** Kleine grijze regel in de tijdlijn voor een systeemgebeurtenis (status, toewijzing, tags, ...). */
export function TimelineEvent({ activity }: { activity: TicketActivity }) {
  return (
    <p className="ticket-timeline__event">
      {describeActivity(activity)}
      {" · "}
      <time dateTime={activity.created_at}>{formatTime(activity.created_at)}</time>
    </p>
  );
}
