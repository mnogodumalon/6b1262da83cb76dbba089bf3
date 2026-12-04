/**
 * useTestergebnisEintragenFlow — the plumbing of the flow « Testergebnis eintragen », generated from the plan.
 *
 * Changes `testfaelle`: the record to change is picked (`flow.pick('testfaelle')`), the form is prefilled with its values; asks `ergebnis`, `tester_vorname`, `tester_nachname`, `tester_email`, `bemerkungen`; sets `ausfuehrungsdatum` itself.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 3)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   const flow = useTestergebnisEintragenFlow({
 *     steps: { testfaelle: 1, ergebnis: 2, tester_vorname: 2, tester_nachname: 2, tester_email: 2, bemerkungen: 2 },
 *     items: { testfaelle: r => ({ id: r.id, title: fieldText(r, 'titel') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     // the record this flow changes: <EntitySelectStep {...flow.picks.testfaelle.select} {...flow.pick('testfaelle')} />
 *     <Bound form={flow.forms.testfaelle} name="ergebnis" />
 *     <Bound form={flow.forms.testfaelle} name="tester_vorname" />
 *     <Bound form={flow.forms.testfaelle} name="tester_nachname" />
 *     <Bound form={flow.forms.testfaelle} name="tester_email" />
 *     <Bound form={flow.forms.testfaelle} name="bemerkungen" />
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useState } from 'react';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,
  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';
export type TestergebnisEintragenFieldKey = 'bemerkungen' | 'ergebnis' | 'tester_email' | 'tester_nachname' | 'tester_vorname' | 'testfaelle';

export interface TestergebnisEintragenForms {
  testfaelle: StepForm<'testfaelle'>;
}

// Alias so the option generics stay readable.
type Key = TestergebnisEintragenFieldKey;

export interface TestergebnisEintragenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    testfaelle?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
}

const DEFAULT_STEPS: Record<string, number> = {"bemerkungen": 2, "ergebnis": 2, "tester_email": 2, "tester_nachname": 2, "tester_vorname": 2, "testfaelle": 1};
export const TESTERGEBNISEINTRAGEN_REVIEW_STEP = 3;

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}

export function useTestergebnisEintragenFlow(options: TestergebnisEintragenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const [testfaelleTargetId, setTestfaelleTargetId] = useState<string | null>(null);
  const testfaelle = useStepForm('testfaelle', {
    fields: ["ergebnis", "tester_vorname", "tester_nachname", "tester_email", "bemerkungen"],
    steps: only(steps, ["ergebnis", "tester_vorname", "tester_nachname", "tester_email", "bemerkungen"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["ergebnis", "tester_vorname", "tester_nachname", "tester_email", "bemerkungen"]),
    messages: only(options.messages as Record<string, string> | undefined, ["ergebnis", "tester_vorname", "tester_nachname", "tester_email", "bemerkungen"]),
  });
  const forms: TestergebnisEintragenForms = { testfaelle };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [testfaelle];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    testfaelle: useRecordSearch(servicePort, 'testfaelle', withPickPolicy('testfaelle', {
      searchFields: ["titel", "beschreibung"] as never,
      filter: "r.v_ergebnis == 'offen'",
      where: (r: JourneyRecord) => (fieldLookup(r, "ergebnis")?.key ?? null) === "offen",
      toItem: options.items?.testfaelle as never,
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:testergebnis-eintragen:read:${entity}`);
  const picks = {
    testfaelle: { ...searches.testfaelle, select: { ...searches.testfaelle.select, create: false as boolean, hint: hintFor('testfaelle', 'testfaelle', {"conditions": [{"field": "ergebnis", "op": "eq", "value": "offen"}], "mode": "all"} as PickWhere | null) } },
  };

  const plan: PlanStep[] = [
    {
      key: 'testfaelle', entity: 'testfaelle', form: testfaelle, primary: true,
      updates: () => testfaelleTargetId ?? undefined,
      // the review names the record this step changes; "Ändern" leads back to its pick
      target: () => testfaelleTargetId
        ? { key: 'target:testfaelle', label: entityLabel('testfaelle'), value: picks.testfaelle.labelOf(testfaelleTargetId) ?? testfaelleTargetId, step: steps.testfaelle }
        : undefined,
      values: (): FormValues => ({
        ausfuehrungsdatum: policyFixedValue('testfaelle', 'ausfuehrungsdatum') ?? todayIso(),
      }),

      // the planner's assumptions that first act here — shown once with „Passt“ / „ändern“
      notices: () => [{"assumed": "das heutige Datum", "id": "ausfuehrungsdatum-heute", "question": "Welches Ausf\u00fchrungsdatum gilt beim Eintragen eines Ergebnisses?"}],
    },
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'testergebnis-eintragen' });

  /** The record(s) this flow CHANGES: picked through {...flow.picks.<entity>.select} {...flow.pick('<entity>')};
   *  picking prefills the form with the record's current values, and the plan step updates that record. */
  const targets = {
    testfaelle: {
      selectedId: testfaelleTargetId,
      onSelect: (id: string) => {
        setTestfaelleTargetId(id);
        const rec = picks.testfaelle.recordOf(id);
        if (rec) testfaelle.reset({ ergebnis: fieldLookup(rec, "ergebnis")?.key, tester_vorname: fieldText(rec, "tester_vorname"), tester_nachname: fieldText(rec, "tester_nachname"), tester_email: fieldText(rec, "tester_email"), bemerkungen: fieldText(rec, "bemerkungen"), });
      },
      get record(): JourneyRecord | undefined { return testfaelleTargetId ? picks.testfaelle.recordOf(testfaelleTargetId) : undefined; },
    },
  };
  // Opened for one record — `#/intents/testergebnis-eintragen?record=<id>`, the dashboard's
  // flowActionFor(): that record is the one to change. Loaded, taken into the
  // pick and selected — when this flow may change it at all (the pick's rule).
  const [linkedId] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record'));
  useEffect(() => {
    if (!linkedId) return;
    let on = true;
    void servicePort.get('testfaelle', linkedId).then(rec => {
      if (!on || !rec || !((r: JourneyRecord) => (fieldLookup(r, "ergebnis")?.key ?? null) === "offen")(rec)) return;
      picks.testfaelle.adopt(rec);
      targets.testfaelle.onSelect(rec.id);
    }).catch(() => undefined);
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, [linkedId]);
  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: TestergebnisEintragenFieldKey) => {
    if (field in targets) {
      const t = targets[field as keyof typeof targets];
      return { selectedId: t.selectedId, onSelect: t.onSelect };
    }
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id)),
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: TestergebnisEintragenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    && Object.entries(targets).every(([k, t]) => steps[k] !== n || !!t.selectedId);
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); setTestfaelleTargetId(null); };

  return {
    slug: 'testergebnis-eintragen' as const,
    draftKey: 'testergebnis-eintragen' as const,
    entity: 'testfaelle' as const,
    form: testfaelle,
    forms, formList, picks, submit, steps, targets,    reviewStep: TESTERGEBNISEINTRAGEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,
    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    port: servicePort,
  };
}

export type TestergebnisEintragenFlow = ReturnType<typeof useTestergebnisEintragenFlow>;
