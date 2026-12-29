type Precision = 'smart' | 'word' | 'char';

export interface DiffOptions {
  precision: Precision;
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
  ignoreBlankLines: boolean;
  /** Regular expression source. Matching text is ignored when comparing. */
  ignorePattern: string;
}

export const DEFAULT_OPTIONS: DiffOptions = {
  precision: 'smart',
  ignoreWhitespace: false,
  ignoreCase: false,
  ignoreBlankLines: false,
  ignorePattern: '',
};

/** Half-open [from, to) character range inside a line. */
export type Range = [from: number, to: number];

/**
 * eq   - same on both sides (or differing only in ignored ways)
 * mod  - one line edited into another
 * del  - only in the original
 * ins  - only in the changed text
 * skip - an ignored blank line present on one side only
 */
type RowType = 'eq' | 'mod' | 'del' | 'ins' | 'skip';

export interface Row {
  t: RowType;
  /** Zero-based line numbers, or -1 when the side has no line. */
  a: number;
  b: number;
  ra?: Range[];
  rb?: Range[];
  /** For moved lines: the zero-based line number on the other side. */
  moved?: number;
}

/** A contiguous run of changes; line ranges are half-open. */
export interface Hunk {
  rowFrom: number;
  rowTo: number;
  aFrom: number;
  aTo: number;
  bFrom: number;
  bTo: number;
}

interface DiffStats {
  added: number;
  removed: number;
  modified: number;
  moved: number;
  unchanged: number;
}

export interface DiffResult {
  rows: Row[];
  hunks: Hunk[];
  stats: DiffStats;
}
