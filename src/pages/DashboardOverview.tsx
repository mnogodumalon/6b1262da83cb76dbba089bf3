import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { IconPlus, IconAlertTriangle, IconFlag, IconCalendarDue } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor } from '@/config/plan';
import { LOOKUP_OPTIONS } from '@/types/app';
import { lookupKey, formatDate } from '@/lib/formatters';
import { useClock, gruss, namen } from '@/lib/polish';
import { tx, appLabel } from '@/i18n';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { KanbanWidget, type KanbanCard, type KanbanColumn, type KanbanTone } from '@/components/widgets/KanbanWidget';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';

// Analyse: ein Status-Board (Ergebnis) ist der natürliche Arbeitsplatz für Testfälle → KanbanWidget (wide).
// Hero: keiner (kein Schreib-Resolver ohne Ablauf); Board ist Hero. KPIs als StatStrip, Aside: Arbeitsliste
// (Priorität hoch, offen) + Chart nach Priorität. Mobil: Kanban paginiert Spalten selbst.
type Filter = 'all' | 'high' | 'due';

function toneFor(key: string | undefined): KanbanTone {
  if (key === 'bestanden') return 'success';
  if (key === 'fehlgeschlagen') return 'warning';
  return 'default';
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { testfaelle } = data;
  const crud = useEntityCrud(data);
  const clock = useClock();
  const [filter, setFilter] = useState<Filter>('all');
  const today = format(clock, 'yyyy-MM-dd');

  const columns = useMemo<KanbanColumn[]>(
    () => (LOOKUP_OPTIONS['testfaelle']?.['ergebnis'] ?? []).map(o => ({ key: o.key, label: o.label })),
    [],
  );

  const isOpen = (r: (typeof testfaelle)[number]) => (lookupKey(r.fields.ergebnis) ?? 'offen') === 'offen';
  const openHigh = testfaelle.filter(r => isOpen(r) && lookupKey(r.fields.prioritaet) === 'hoch');
  const overdue = testfaelle.filter(r => isOpen(r) && !!r.fields.ausfuehrungsdatum && r.fields.ausfuehrungsdatum.slice(0, 10) < today);
  const failed = testfaelle.filter(r => lookupKey(r.fields.ergebnis) === 'fehlgeschlagen');
  const openAll = testfaelle.filter(isOpen);
  const passed = testfaelle.filter(r => lookupKey(r.fields.ergebnis) === 'bestanden');
  const done = passed.length + failed.length;
  const rate = done > 0 ? Math.round((passed.length / done) * 100) : 0;

  const shown = filter === 'high' ? openHigh : filter === 'due' ? overdue : testfaelle;

  const cards = useMemo<KanbanCard[]>(
    () => shown.map(r => {
      const key = lookupKey(r.fields.ergebnis) ?? 'offen';
      const who = [r.fields.tester_vorname, r.fields.tester_nachname].filter(Boolean).join(' ');
      const parts = [r.fields.prioritaet?.label, r.fields.ausfuehrungsdatum ? formatDate(r.fields.ausfuehrungsdatum) : '', who].filter(Boolean);
      return {
        id: `testfaelle:${r.record_id}`,
        column: key,
        title: r.fields.titel ?? '—',
        subtitle: parts.join(' · '),
        tone: toneFor(key),
      };
    }),
    [shown],
  );

  const chartRows = useMemo<ChartRow<(typeof testfaelle)[number]>[]>(
    () => testfaelle.map(r => ({ id: `testfaelle:${r.record_id}`, data: r })),
    [testfaelle],
  );

  const namesOf = (rs: typeof testfaelle) => namen(rs.map(r => r.fields.titel ?? ''));
  let context: string;
  if (testfaelle.length === 0) context = tx('Lege deinen ersten Testfall an.');
  else if (failed.length > 0) context = tx`Fehlgeschlagen: ${namesOf(failed)} — das braucht jetzt Aufmerksamkeit.`;
  else if (openHigh.length > 0) context = tx`Wichtig und noch offen: ${namesOf(openHigh)}.`;
  else if (openAll.length > 0) context = tx`Noch offen: ${namesOf(openAll)}.`;
  else context = tx('Alle Testfälle sind abgeschlossen — gut gemacht.');

  const openDetailById = (id: string) => {
    const rec = testfaelle.find(r => r.record_id === id);
    if (rec) crud.testfaelle.openDetail(rec);
  };

  const resultAction = (id: string) => {
    const go = flowActionFor('testfaelle', 'ergebnis', id, 'bestanden');
    return go ? { label: tx('Ergebnis eintragen'), onClick: go } : undefined;
  };

  const kpis = (
    <StatStrip>
      <StatStripItem
        title={tx('Hohe Priorität offen')}
        value={openHigh.length}
        icon={<IconFlag size={16} />}
        tone={openHigh.length > 0 ? 'warning' : 'default'}
        onClick={() => setFilter(f => (f === 'high' ? 'all' : 'high'))}
        active={filter === 'high'}
      />
      <StatStripItem
        title={tx('Überfällig')}
        value={overdue.length}
        icon={<IconCalendarDue size={16} />}
        tone={overdue.length > 0 ? 'destructive' : 'default'}
        onClick={() => setFilter(f => (f === 'due' ? 'all' : 'due'))}
        active={filter === 'due'}
      />
      <StatStripItem
        title={tx('Bestehensquote')}
        value={done > 0 ? `${rate} %` : '—'}
        icon={<IconAlertTriangle size={16} />}
        tone={done > 0 && rate >= 80 ? 'success' : 'default'}
      />
    </StatStrip>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        {crud.testfaelle.canWrite && (
          <Button onClick={() => crud.testfaelle.openCreate({ ergebnis: 'offen' })}>
            <IconPlus size={16} className="shrink-0" />
            <span>{tx('Neuer Testfall')}</span>
          </Button>
        )}
      </div>

      <DashboardGrid
        variant="wide"
        kpis={testfaelle.length > 0 ? kpis : undefined}
        aside={
          <>
            <WorkList
              title={tx('Hohe Priorität — noch offen')}
              items={openHigh.map(r => ({
                id: r.record_id,
                title: r.fields.titel ?? '—',
                secondLine: (
                  <>
                    <span className="font-medium text-amber-600">{r.fields.prioritaet?.label}</span>
                    <span className="text-muted-foreground"> · {formatDate(r.fields.ausfuehrungsdatum)}</span>
                  </>
                ),
                action: resultAction(r.record_id),
              }))}
              onItemClick={openDetailById}
              empty={{
                text: tx('Keine offenen Testfälle mit hoher Priorität.'),
                action: crud.testfaelle.canWrite ? { label: tx('Neuer Testfall'), onClick: () => crud.testfaelle.openCreate({ prioritaet: 'hoch', ergebnis: 'offen' }) } : undefined,
              }}
            />
            <ChartWidget
              title={tx('Testfälle nach Priorität')}
              rows={chartRows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.prioritaet, label: tx('Priorität') }}
            />
          </>
        }
        primary={
          <KanbanWidget
            cards={cards}
            columns={columns}
            onCardClick={card => openDetailById(card.id.split(':')[1] ?? '')}
            onAddCard={crud.testfaelle.canWrite ? (col => crud.testfaelle.openCreate({ ergebnis: col })) : undefined}
          />
        }
      />
      <span className="sr-only">{appLabel('testfaelle')}</span>
      {crud.surfaces}
    </div>
  );
}
