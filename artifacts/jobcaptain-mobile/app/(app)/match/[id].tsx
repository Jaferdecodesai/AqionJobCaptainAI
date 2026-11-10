import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetEmailStatsQueryKey,
  getGetMatchQueryKey,
  getListEmailsQueryKey,
  getListMatchesQueryKey,
  useApproveMatch,
  useCreateEmail,
  useGetMatch,
  useGetProfile,
  useSkipMatch,
  useTailorMatch,
} from '@workspace/api-client-react';
import { Banner, Button, Card, Chip, CompanyAvatar, EmptyState, ScoreBadge, SectionLabel, T, tap } from '@/components/ui';
import { LowFitNote } from '@/components/LowFitNote';
import { useColors } from '@/hooks/useColors';
import { errorMessage } from '@/lib/api';
import { isLowFit } from '@/lib/fit';
import { fonts } from '@/constants/colors';

export default function MatchDetail() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const matchId = Number(id);
  const match = useGetMatch(matchId, { query: { enabled: Number.isFinite(matchId), queryKey: getGetMatchQueryKey(matchId) } });
  const approve = useApproveMatch();
  const skip = useSkipMatch();
  const tailor = useTailorMatch();
  const profile = useGetProfile();
  const createEmail = useCreateEmail();
  const [toEmail, setToEmail] = useState<string>('');
  const [problem, setProblem] = useState<string | null>(null);

  const m = match.data;
  if (!m) {
    return <EmptyState icon="loader" title={match.isError ? 'Could not load this job' : 'Loading…'} />;
  }

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: getGetMatchQueryKey(matchId) });
    void qc.invalidateQueries({ queryKey: getListMatchesQueryKey() });
  };

  const tailorApply = () => {
    setProblem(null);
    tailor.mutate(
      { id: matchId },
      {
        onSuccess: () => {
          approve.mutate(
            { id: matchId },
            {
              onSuccess: () => {
                tap('success');
                refresh();
              },
              onError: (e) => setProblem(errorMessage(e)),
            },
          );
        },
        onError: (e) => setProblem(errorMessage(e)),
      },
    );
  };

  const writeEmail = () => {
    setProblem(null);
    createEmail.mutate(
      { data: { matchId, toEmail: toEmail.trim() } },
      {
        onSuccess: (email) => {
          tap('success');
          void qc.invalidateQueries({ queryKey: getListEmailsQueryKey() });
          void qc.invalidateQueries({ queryKey: getGetEmailStatsQueryKey() });
          refresh();
          router.push(`/email/${email.id}`);
        },
        onError: (e) => setProblem(errorMessage(e)),
      },
    );
  };

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail.trim());

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <CompanyAvatar name={m.job.company} size={60} />
        <View style={{ flex: 1 }}>
          <T weight="bold" size={20} style={{ lineHeight: 26 }}>
            {m.job.title}
          </T>
          <T size={14} color={colors.mutedForeground}>
            {m.job.company} · {m.job.location}
          </T>
        </View>
        <ScoreBadge score={m.score} size={58} />
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
        <Chip label={m.status === 'approved' ? 'Approved' : m.status === 'skipped' ? 'Skipped' : 'New'} tone={m.status === 'approved' ? 'lime' : 'neutral'} />
        {m.job.workMode && <Chip label={m.job.workMode} tone="violet" />}
        <Chip label={`${m.mustHavesMet}/${m.mustHavesTotal} must-haves`} tone={m.mustHavesMet === m.mustHavesTotal ? 'lime' : 'warn'} />
      </View>

      <Card style={{ marginTop: 16 }}>
        <T size={15}>{m.verdict}</T>
        <LowFitNote
          show={isLowFit(m.score, profile.data?.minMatchScore ?? 60)}
          pending={tailor.isPending || approve.isPending}
          onApply={tailorApply}
        />
      </Card>

      {m.strengths.length > 0 && (
        <>
          <SectionLabel>Why you fit</SectionLabel>
          <View style={{ gap: 8 }}>
            {m.strengths.map((s, i) => (
              <View key={i} style={styles.line}>
                <Feather name="check" size={16} color={colors.accent} style={{ marginTop: 3 }} />
                <T size={14} style={{ flex: 1 }}>
                  {s}
                </T>
              </View>
            ))}
          </View>
        </>
      )}
      {m.gaps.length > 0 && (
        <>
          <SectionLabel>Watch out</SectionLabel>
          <View style={{ gap: 8 }}>
            {m.gaps.map((g, i) => (
              <View key={i} style={styles.line}>
                <Feather name="alert-triangle" size={15} color={colors.warning} style={{ marginTop: 3 }} />
                <T size={14} color={colors.mutedForeground} style={{ flex: 1 }}>
                  {g}
                </T>
              </View>
            ))}
          </View>
        </>
      )}

      <SectionLabel>Email the recruiter</SectionLabel>
      <Card style={{ gap: 12 }}>
        <T size={13} color={colors.mutedForeground}>
          The Captain writes a cover letter for this role and attaches a CV tailored to it. You review before anything is sent.
        </T>
        <TextInput
          testID="recruiter-email"
          value={toEmail}
          onChangeText={setToEmail}
          placeholder="recruiter@company.com"
          placeholderTextColor={colors.mutedForeground}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.foreground }]}
        />
        {problem && <Banner text={problem} />}
        <Button
          testID="write-email"
          label={createEmail.isPending ? 'Tailoring your CV…' : 'Write the email'}
          icon="edit-3"
          onPress={writeEmail}
          loading={createEmail.isPending}
          disabled={!validEmail}
        />
      </Card>

      <View style={{ gap: 10, marginTop: 20 }}>
        {m.status === 'new' && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              label="Skip"
              icon="x"
              variant="outline"
              style={{ flex: 1 }}
              loading={skip.isPending}
              onPress={() => skip.mutate({ id: matchId, data: {} }, { onSuccess: () => { refresh(); router.back(); }, onError: (e) => setProblem(errorMessage(e)) })}
              testID="detail-skip"
            />
            <Button
              label="Approve"
              icon="check"
              variant="accent"
              style={{ flex: 1 }}
              loading={approve.isPending}
              onPress={() => approve.mutate({ id: matchId }, { onSuccess: () => { tap('success'); refresh(); }, onError: (e) => setProblem(errorMessage(e)) })}
              testID="detail-approve"
            />
          </View>
        )}
        <Button label="Open job posting" icon="external-link" variant="ghost" onPress={() => void WebBrowser.openBrowserAsync(m.job.url)} testID="open-posting" />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: 10 },
  input: { height: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: 15 },
});
