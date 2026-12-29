# Comb

Repairs CSV files: duplicates, columns, separators and broken accents.

**Relative size:** medium

## First version

Detect the separator and encoding, remove duplicates and empty rows, choose and rename columns, unify dates, undo and export.

## Can share with Diffalyze

Text encoding detection, block rendering for thousands of rows and the undo history.

## Libraries

`papaparse` (MIT).

## Watch out for

Do not guess silently: 03/04 may be March or April, and codes with leading zeros are not numbers. When exporting, neutralise cells that Excel would run as a formula.
