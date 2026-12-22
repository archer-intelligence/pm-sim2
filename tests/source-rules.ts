/** Checks for the structural rules in README sections 11.2 and 11.3. */

const ENGINE_BANS: [RegExp, string][] = [
  [/\bfrom\s+['"](react|react-dom|zustand)(\/[^'"]*)?['"]/, 'imports a UI library'],
  [/\bfrom\s+['"][^'"]*\/(ui|persistence)\//, 'imports from ui or persistence'],
  [/\bMath\.random\b/, 'calls Math.random'],
  [/\bDate\.now\b|\bnew Date\(\s*\)|\bperformance\.now\b/, 'reads the clock'],
  [/\b(window|document|localStorage|indexedDB)\./, 'touches the browser'],
];

export const MAX_LINES = 400;

export function engineViolations(source: string): string[] {
  return ENGINE_BANS.filter(([pattern]) => pattern.test(source)).map(([, reason]) => reason);
}

export function isTooLong(source: string): boolean {
  return source.trimEnd().split('\n').length > MAX_LINES;
}
