import type { MessagePayload, TransportEventEnvelope } from "../api/types";

export type FeedRow = {
  messageId: string;
  role: string;
  content: string;
  threadId: string;
  senderName: string;
  atUtc: string;
};

export function projectFeed(events: TransportEventEnvelope[]): FeedRow[] {
  const byId = new Map<string, FeedRow>();

  for (const ev of events) {
    if (
      ev.event_kind !== "message_added" &&
      ev.event_kind !== "message_completed" &&
      ev.event_kind !== "message_edited"
    )
      continue;

    const p = ev.payload as MessagePayload;
    if (!p.content) continue;
    if (p.audience === "SelfOnly") continue;

    const messageId = p.message_id ?? ev.client_event_id;
    const row: FeedRow = {
      messageId,
      role: p.role ?? "user",
      content: ev.event_kind === "message_edited" ? p.content : p.content,
      threadId: p.thread_id ?? "general",
      senderName: ev.sender.display_name || ev.sender.member_id,
      atUtc: ev.occurred_at_utc,
    };
    byId.set(messageId, row);
  }

  return [...byId.values()].sort((a, b) => a.atUtc.localeCompare(b.atUtc));
}

export function mergeFeedRows(existing: FeedRow[], incoming: TransportEventEnvelope[]): FeedRow[] {
  const map = new Map(existing.map((r) => [r.messageId, r]));
  for (const row of projectFeed(incoming)) map.set(row.messageId, row);
  return [...map.values()].sort((a, b) => a.atUtc.localeCompare(b.atUtc));
}
