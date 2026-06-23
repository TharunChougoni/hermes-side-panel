export type HermesSseEvent = {
  event: string;
  data: any;
};

function parseBlock(block: string): HermesSseEvent | null {
  const lines = block.split(/\r?\n/);
  let event = 'message';
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('event:')) {
      event = line.slice('event:'.length).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice('data:'.length).trimStart());
    }
  }

  if (dataLines.length === 0) return null;
  const raw = dataLines.join('\n');
  let data: any = raw;
  try {
    data = JSON.parse(raw);
  } catch {
    // Keep raw string for non-JSON SSE payloads.
  }
  return { event, data };
}

export function parseSseEvents(chunks: string[]): HermesSseEvent[] {
  const text = chunks.join('');
  const blocks = text.split(/\r?\n\r?\n/);
  return blocks.map(parseBlock).filter((event): event is HermesSseEvent => Boolean(event));
}

export class SseStreamParser {
  private buffer = '';

  push(chunk: string): HermesSseEvent[] {
    this.buffer += chunk;
    const events: HermesSseEvent[] = [];

    while (true) {
      const match = this.buffer.match(/\r?\n\r?\n/);
      if (!match || match.index === undefined) break;
      const end = match.index;
      const delimiterLength = match[0].length;
      const block = this.buffer.slice(0, end);
      this.buffer = this.buffer.slice(end + delimiterLength);
      const event = parseBlock(block);
      if (event) events.push(event);
    }

    return events;
  }

  flush(): HermesSseEvent[] {
    if (!this.buffer.trim()) return [];
    const event = parseBlock(this.buffer);
    this.buffer = '';
    return event ? [event] : [];
  }
}
