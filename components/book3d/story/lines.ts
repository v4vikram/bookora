/** a line of a voice-over clip: when it starts (seconds) and who speaks it */
export interface SpokenLine {
  t: number
  who: string
}

/**
 * Splits a page's text into the lines the voice speaks one after another:
 * a quote starts a new line, and so does every sentence. The voice script is
 * split by the same rule (scripts/voice/make_voices.py), so line n of the
 * text is line n of the clip's timing.
 */
export function splitLines(text: string): string[] {
  const parts = text.match(/“[^”]*”|[^“]+/g) ?? []
  return parts
    .flatMap((part) => part.match(/[^.?!…]+[.?!…]+”?|[^.?!…]+$/g) ?? [])
    .map((line) => line.trim())
    .filter(Boolean)
}
