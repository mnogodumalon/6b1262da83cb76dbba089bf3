import type { Testfaelle } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';

export interface TestfaelleDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Testfaelle;
}

export function TestfaelleDetails({
  record,
}: TestfaelleDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('testfaelle', 'titel')} value={record.fields.titel} format="text" />
        <RecordField label={fieldLabel('testfaelle', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('testfaelle', 'ausfuehrungsdatum')} value={record.fields.ausfuehrungsdatum} format="date" />
        <RecordField label={fieldLabel('testfaelle', 'prioritaet')} value={record.fields.prioritaet} format="pill" />
        <RecordField label={fieldLabel('testfaelle', 'ergebnis')} value={record.fields.ergebnis} format="pill" />
        <RecordField label={fieldLabel('testfaelle', 'tester_vorname')} value={record.fields.tester_vorname} format="text" />
        <RecordField label={fieldLabel('testfaelle', 'tester_nachname')} value={record.fields.tester_nachname} format="text" />
        <RecordField label={fieldLabel('testfaelle', 'tester_email')} value={record.fields.tester_email} format="email" />
        <RecordField label={fieldLabel('testfaelle', 'bemerkungen')} value={record.fields.bemerkungen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.TESTFAELLE} recordId={record.record_id} readOnly={!perms.canWrite('testfaelle')} />
    </>
  );
}
