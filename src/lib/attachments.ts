export type HermesTextPart = { type: 'text'; text: string };
export type HermesImagePart = { type: 'image_url'; image_url: { url: string } };
export type HermesContentPart = HermesTextPart | HermesImagePart;

const DEFAULT_TEXT_LIMIT = 120_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.slice(i, i + chunkSize));
  }
  return btoa(binary);
}

function safeMime(file: File): string {
  return file.type || 'application/octet-stream';
}

export async function fileToHermesContentParts(file: File, textLimit = DEFAULT_TEXT_LIMIT): Promise<HermesContentPart[]> {
  const mime = safeMime(file);

  if (mime.startsWith('image/')) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    return [{ type: 'image_url', image_url: { url: `data:${mime};base64,${bytesToBase64(bytes)}` } }];
  }

  if (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    mime === 'application/xml' ||
    /\.(txt|md|markdown|json|csv|ts|tsx|js|jsx|py|rs|go|java|c|cpp|h|hpp|css|html|xml|yaml|yml|toml|ini|sh|fish|zsh|sql)$/i.test(file.name)
  ) {
    const fullText = await file.text();
    const truncated = fullText.length > textLimit;
    const text = truncated ? `${fullText.slice(0, textLimit)}\n\n[Truncated: ${fullText.length - textLimit} characters omitted]` : fullText;
    return [{
      type: 'text',
      text: `[Attached File: ${file.name} | ${mime} | ${file.size} bytes]\n\n${text}\n\n[End Attached File: ${file.name}]`,
    }];
  }

  return [{
    type: 'text',
    text: `[Unsupported attachment: ${file.name} | ${mime} | ${file.size} bytes]\nHermes side panel v1 can inline images and text/code files. For PDFs/binary files, use a local path or wait for native Hermes file resources.`,
  }];
}

export async function buildHermesContentParts(text: string, files: File[] = []): Promise<HermesContentPart[]> {
  const parts: HermesContentPart[] = [];
  if (text.trim()) parts.push({ type: 'text', text: text.trim() });
  for (const file of files) {
    parts.push(...await fileToHermesContentParts(file));
  }
  return parts;
}

export async function textWithAttachments(text: string, files: File[] = []): Promise<string> {
  return JSON.stringify(await buildHermesContentParts(text, files));
}
