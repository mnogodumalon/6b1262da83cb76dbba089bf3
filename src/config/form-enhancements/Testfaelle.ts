// Auto-generated. Per-entity form-enhancements config for "Testfälle".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["titel", "prioritaet", "ergebnis", "ausfuehrungsdatum", {"row": ["tester_vorname", "tester_nachname"]}, "tester_email", "beschreibung", "bemerkungen"],
  defaults: {
    'ergebnis': { kind: 'lookup', key: 'offen', label: 'Offen' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
