export type TransportEventEnvelope = {
  schema_version: number;
  seq: number;
  team_id: string;
  topic_id: string;
  client_event_id: string;
  occurred_at_utc: string;
  event_kind: string;
  sender: {
    member_id: string;
    display_name: string;
    sender_role: string;
    client_kind: string;
  };
  payload: Record<string, unknown>;
};

export type MessagePayload = {
  message_id?: string;
  role?: string;
  content?: string;
  thread_id?: string;
  audience?: string;
};

export type TokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
};

export type TopicDto = {
  topic_id: string;
  team_id: string;
  title: string;
  spine_key?: string | null;
};
