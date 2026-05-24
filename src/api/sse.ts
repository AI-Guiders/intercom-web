import type { TransportEventEnvelope } from "./types";

export async function* readTeamSse(
  apiBase: string,
  teamId: string,
  accessToken: string,
  signal?: AbortSignal,
): AsyncGenerator<TransportEventEnvelope> {
  const url = `${apiBase}/api/v1/teams/${encodeURIComponent(teamId)}/stream`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "text/event-stream" },
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`SSE ${res.status}`);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) >= 0) {
      const block = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      const data = parseSseDataLines(block);
      if (!data) continue;
      try {
        yield JSON.parse(data) as TransportEventEnvelope;
      } catch {
        // skip malformed
      }
    }
  }
}

function parseSseDataLines(block: string): string | null {
  const lines = block.split("\n");
  const dataLines: string[] = [];
  for (const line of lines) {
    if (line.startsWith("data:")) dataLines.push(line.slice(5).trimStart());
  }
  return dataLines.length > 0 ? dataLines.join("\n") : null;
}
