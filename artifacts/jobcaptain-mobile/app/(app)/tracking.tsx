import React from 'react';
import { ScrollView } from 'react-native';
import { useListApplications } from '@workspace/api-client-react';
import { Card, EmptyState, T } from '@/components/ui';
import { useColors } from '@/hooks/useColors';

export default function TrackingScreen() {
  const colors = useColors();
  const applications = useListApplications();
  const rows = applications.data ?? [];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, gap: 12 }}>
      <T size={14} color={colors.mutedForeground}>
        Ready means you approved it. Submitted means you recorded that you applied. A mailbox draft is not a submission.
      </T>
      {!rows.length ? (
        <EmptyState icon="briefcase" title="Nothing in the tracker" body="Approve a match and it will show here as ready." />
      ) : rows.map((row) => (
        <Card key={row.id} style={{ gap: 4 }}>
          <T weight="semibold">{row.job.title}</T>
          <T size={13} color={colors.mutedForeground}>{row.job.company} · {row.status} · {row.channel}</T>
          {row.notes ? <T size={13}>{row.notes}</T> : null}
        </Card>
      ))}
    </ScrollView>
  );
}
