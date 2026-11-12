export const MY_TICKETS_ID = "mine";
export const ALL_INBOXES_ID = "all";

/** Only the "Mijn tickets" tab filters on tickets assigned to the current user. */
export function isMyQueueDefaultForInbox(tabId: string): boolean {
  return tabId === MY_TICKETS_ID;
}

/** Returns the inbox id to filter on, or undefined for the "Mijn tickets" and "Alle tickets" tabs. */
export function getInboxFilter(tabId: string): string | undefined {
  return tabId === MY_TICKETS_ID || tabId === ALL_INBOXES_ID ? undefined : tabId;
}
