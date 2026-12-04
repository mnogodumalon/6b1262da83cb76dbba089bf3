import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Testfaelle {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    beschreibung?: string;
    ausfuehrungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    prioritaet?: LookupValue;
    ergebnis?: LookupValue;
    tester_vorname?: string;
    tester_nachname?: string;
    tester_email?: string;
    bemerkungen?: string;
  };
}

export const APP_IDS = {
  TESTFAELLE: '6b1262d1612dda591abd4850',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'testfaelle': {
    prioritaet: [{ key: "niedrig", get label() { return lookupLabel('testfaelle', 'prioritaet', "niedrig") ?? "Niedrig"; } }, { key: "mittel", get label() { return lookupLabel('testfaelle', 'prioritaet', "mittel") ?? "Mittel"; } }, { key: "hoch", get label() { return lookupLabel('testfaelle', 'prioritaet', "hoch") ?? "Hoch"; } }],
    ergebnis: [{ key: "offen", get label() { return lookupLabel('testfaelle', 'ergebnis', "offen") ?? "Offen"; } }, { key: "bestanden", get label() { return lookupLabel('testfaelle', 'ergebnis', "bestanden") ?? "Bestanden"; } }, { key: "fehlgeschlagen", get label() { return lookupLabel('testfaelle', 'ergebnis', "fehlgeschlagen") ?? "Fehlgeschlagen"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'testfaelle': {
    'titel': 'string/text',
    'beschreibung': 'string/textarea',
    'ausfuehrungsdatum': 'date/date',
    'prioritaet': 'lookup/radio',
    'ergebnis': 'lookup/select',
    'tester_vorname': 'string/text',
    'tester_nachname': 'string/text',
    'tester_email': 'string/email',
    'bemerkungen': 'string/textarea',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateTestfaelle = StripLookup<Testfaelle['fields']>;