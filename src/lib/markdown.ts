export function normalizeMathDelimiters(markdown: string): string {
  return markdown
    .replace(/\\\[((?:.|\n)*?)\\\]/g, (_match, body: string) => `\n$$\n${body.trim()}\n$$\n`)
    .replace(/\\\(((?:.|\n)*?)\\\)/g, (_match, body: string) => `$${body}$`);
}
