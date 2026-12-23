const STEP_HEADING = /^(step|шаг|pas)\s*\d+\s*[:.)-]?$/i;
const STEP_PREFIX = /^(?:(?:step|шаг|pas)\s*)?\d{1,2}\s*[:.)-]\s*/i;
const SENTENCE_BREAK = /(?<=[.!?])\s+(?=[A-ZА-ЯĂÂÎȘȚ0-9])/u;

/** Paragraphs longer than this are split into sentences so a step stays readable. */
const LONG_PARAGRAPH = 400;

/**
 * Turns TheMealDB's instruction text into numbered steps.
 * Handles line-separated steps, "STEP 1" headings, "1." prefixes and
 * single long paragraphs.
 */
export function splitSteps(instructions: string | null | undefined): string[] {
  if (!instructions) {
    return [];
  }
  const lines = instructions
    .replace(/\r\n?/g, '\n')
    .split(/\n+/)
    .map((line) => line.replace(/^[\s•▢*-]+/, '').trim())
    .filter((line) => line && !STEP_HEADING.test(line))
    .map((line) => line.replace(STEP_PREFIX, '').trim())
    .filter(Boolean);

  return lines.flatMap((line) =>
    line.length > LONG_PARAGRAPH && lines.length < 3
      ? line
          .split(SENTENCE_BREAK)
          .map((s) => s.trim())
          .filter(Boolean)
      : [line],
  );
}
