/** Source lines, with blank lines and trailing whitespace removed from the count. */
export function sourceLines(src: string): string[] {
  return src.replace(/\r\n/g, '\n').split('\n').filter(l => l.trim().length > 0)
}

/** Leading BASIC line number, or null when the dialect has none (QBasic). */
export function leadingLineNumber(line: string): number | null {
  const m = line.trim().match(/^(\d+)\b/)
  return m ? Number(m[1]) : null
}
