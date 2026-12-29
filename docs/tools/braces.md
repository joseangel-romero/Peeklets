# Braces

Tidies, checks and converts JSON, and explains errors in plain words.

**Relative size:** small

## First version

Format and minify, collapsible tree, point to the line with the error, compare two JSON documents regardless of key order, convert to CSV.

## Can share with Diffalyze

The diff engine, syntax colours, search and share links.

## Libraries

`jsonc-parser` (MIT) to locate errors.

## Watch out for

`JSON.parse` rounds very long numbers, which is serious for identifiers. If schemas are validated, `ajv` generates code at run time and the security policy blocks it: precompile them.
