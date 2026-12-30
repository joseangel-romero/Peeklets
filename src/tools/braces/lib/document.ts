import { JsonError, parse, type Parsed } from './parse';

/** A text with what was found in it: JSON, a mistake, or nothing while it is empty. */
export interface Doc { text: string; parsed: Parsed | null; error: JsonError | null }
export const NOTHING: Doc = { text: '', parsed: null, error: null };

export function read(text: string): Doc {
  if (!text) return NOTHING;
  try { return { text, parsed: parse(text), error: null }; } catch (error) {
    if (error instanceof JsonError) return { text, parsed: null, error };
    throw error;
  }
}
