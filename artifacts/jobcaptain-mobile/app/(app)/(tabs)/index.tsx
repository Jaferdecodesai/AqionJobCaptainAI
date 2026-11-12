import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetDashboardSummaryQueryKey,
  getListCvsQueryKey,
  useGetDashboardSummary,
  useGetEmailStats,
  useListEmails,
  useListMatches,
  useStartRun,
  useUploadCv,
} from '@workspace/api-client-react';
import {
  Banner,
  Button,
  Card,
  Chip,
  CompanyAvatar,
  Display,
  ScoreBadge,
  SectionLabel,
  Stat,
  T,
  tap,
  useTabBarSpace,
  useTopInset,
} from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { errorMessage, maskEmail, timeAgo } from '@/lib/api';
import { pickCv } from '@/lib/cvUpload';
import { useSecurity } from '@/lib/security';
import { CaptainEmblem, GraffitiWordmark } from '@/components/Brand';

export default function HomeScreen() {
  const colors = useColors();
  const top = useTopInset();
  const bottom = useTabBarSpace();
  const qc = useQueryClient();
  const { showcase } = useSecurity();
  const summary = useGetDashboardSummary();
  const stats = useGetEmailStats();
  const matches = useListMatches({ status: 'new' });
  const emails = useListEmails();
  const startRun = useStartRun();
  const uploadCv = useUploadCv();
  const [notice, setNotice] = useState<{ text: string; tone: 'lime' | 'danger' } | null>(null);

  const s = summary.data;
  const topMatches = [...(matches.data ?? [])].sort((a, b) => b.score - a.score).slice(0, 5);
  const latestSent = (emails.data ?? []).filter((e) => e.status === 'sent').slice(0, 3);

  const refresh = () => {
    void summary.refetch();
    void stats.refetch();
    void matches.refetch();
    void emails.refetch();
  };

  const runNow = () => {
    setNotice(null);
    startRun.mutate(undefined, {
      onSuccess: () => {
        tap('success');
        setNotice({ text: 'Scanning employer career sites. New matches land in a minute or two.', tone: 'lime' });
        void qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      },
      onError: (e) => setNotice({ text: errorMessage(e), tone: 'danger' }),
    });
  };

  const uploadNewCv = async () => {
    setNotice(null);
    try {
      const data = await pickCv();
      if (!data) return;
      uploadCv.mutate(
        { data },
        {
          onSuccess: () => {
            tap('success');
            setNotice({ text: 'CV uploaded. Matching uses this text and does not invent experience.', tone: 'lime' });
            void qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
            void qc.invalidateQueries({ queryKey: getListCvsQueryKey() });
          },
          onError: (e) => setNotice({ text: errorMessage(e, 'Upload failed. Try a PDF or Word file.'), tone: 'danger' }),
        },
      );
    } catch (e) {
      setNotice({ text: e instanceof Error ? e.message : 'Could not read that file.', tone: 'danger' });
    }
  };

  const agentState = s?.runInProgress ? 'Scanning employers' : s?.agentPaused ? 'Paused' : 'On watch';
  const nextRun = s?.nextRunAt ? new Date(s.nextRunAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: top + 12, paddingBottom: bottom, paddingHorizontal: 20 }}
      refreshControl={<RefreshControl refreshing={summary.isRefetching} onRefresh={refresh} tintColor={colors.accent} />}
    >
      <View style={styles.header}>
        <GraffitiWordmark width={144} />
        <CaptainEmblem size={56} />
      </View>
      <View style={{ marginTop: 12 }}>
        <T size={14} color={colors.mutedForeground}>
          {s?.firstName ? `Hey ${s.firstName}` : 'Hey there'}
        </T>
        <Display size={32}>Today</Display>
      </View>

      {notice && (
        <View style={{ marginTop: 14 }}>
          <Banner text={notice.text} tone={notice.tone} />
        </View>
      )}

      <LinearGradient colors={[colors.primary, colors.primaryDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.agent}>
        <View style={styles.agentTop}>
          <View style={[styles.pulse, { backgroundColor: s?.agentPaused ? colors.warning : colors.accent }]} />
          <T weight="semibold" size={15} color="#FFFFFF">
            {agentState}
          </T>
          {nextRun && !s?.runInProgress && !s?.agentPaused && (
            <T size={13} color="rgba(255,255,255,0.7)" style={{ marginLeft: 'auto' }}>
              Next sweep {nextRun}
            </T>
          )}
        </View>
        <View style={styles.statRow}>
          <Stat value={s?.newMatches ?? '–'} label="New matches" accent inverse />
          <Stat value={stats.data?.sent ?? '–'} label="Emails sent" inverse />
          <Stat value={stats.data?.companies ?? '–'} label="Companies" inverse />
        </View>
        <Button
          testID="run-now"
          label={s?.runInProgress ? 'Scanning…' : 'Scan jobs now'}
          icon="zap"
          variant="accent"
          onPress={runNow}
          loading={startRun.isPending}
          disabled={s?.runInProgress || (s?.cvCount ?? 0) === 0}
        />
      </LinearGradient>

      {s && s.cvCount === 0 && (
        <Card style={{ marginTop: 16, borderColor: colors.accent, borderStyle: 'dashed' }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Feather name="file-plus" size={26} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <T weight="semibold">Drop your CV to start</T>
              <T size={13} color={colors.mutedForeground}>
                PDF or Word. The Captain reads it, scores jobs against it and tailors it per application.
              </T>
            </View>
          </View>
          <Button testID="upload-cv" label="Upload CV" icon="upload" onPress={uploadNewCv} loading={uploadCv.isPending} style={{ marginTop: 14 }} />
        </Card>
      )}

      <Card style={{ marginTop: 16 }} onPress={() => router.push('/new-post')} testID="paste-post">
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={[styles.iconWrap, { backgroundColor: colors.accentSoft }]}>
            <Feather name="clipboard" size={20} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <T weight="semibold">Saw a hiring post?</T>
            <T size={13} color={colors.mutedForeground}>
              Paste it. The Captain writes the email, tailors your CV and sends it.
            </T>
          </View>
          <Feather name="chevron-right" size={20} color={colors.mutedForeground} />
        </View>
      </Card>

      <SectionLabel action={topMatches.length ? 'Swipe all' : undefined} onAction={() => router.push('/matches')}>
        Hot matches
      </SectionLabel>
      {topMatches.length === 0 ? (
        <Card>
          <T size={14} color={colors.mutedForeground}>
            {matches.isLoading ? 'Loading…' : 'No new matches yet. Run a scan or check back after the next sweep.'}
          </T>
        </Card>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }} style={{ marginHorizontal: -20 }}>
          <View style={{ width: 8 }} />
          {topMatches.map((m) => (
            <Card key={m.id} style={styles.matchCard} onPress={() => router.push(`/match/${m.id}`)} testID={`home-match-${m.id}`}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <CompanyAvatar name={m.job.company} />
                <ScoreBadge score={m.score} size={44} />
              </View>
              <T weight="semibold" numberOfLines={2} style={{ marginTop: 12 }}>
                {m.job.title}
              </T>
              <T size={13} color={colors.mutedForeground} numberOfLines={1}>
                {m.job.company} · {m.job.location}
              </T>
            </Card>
          ))}
          <View style={{ width: 8 }} />
        </ScrollView>
      )}

      <SectionLabel action="Outbox" onAction={() => router.push('/outbox')}>
        Latest sends
      </SectionLabel>
      {latestSent.length === 0 ? (
        <Card>
          <T size={14} color={colors.mutedForeground}>
            Nothing sent yet. Approve a match or paste a hiring post to send your first email.
          </T>
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {latestSent.map((e) => (
            <Card key={e.id} onPress={() => router.push(`/email/${e.id}`)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <CompanyAvatar name={e.company} size={38} />
              <View style={{ flex: 1 }}>
                <T weight="semibold" numberOfLines={1}>
                  {e.role}
                </T>
                <T size={13} color={colors.mutedForeground} numberOfLines={1}>
                  {e.company ?? (showcase ? maskEmail(e.toEmail) : e.toEmail)}
                </T>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Chip label="Sent" tone="lime" icon="check" />
                <T size={12} color={colors.mutedForeground}>
                  {timeAgo(e.sentAt)}
                </T>
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  agent: { marginTop: 18, borderRadius: 24, padding: 18, gap: 18 },
  agentTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pulse: { width: 10, height: 10, borderRadius: 5 },
  statRow: { flexDirection: 'row' },
  iconWrap: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  matchCard: { width: 200 },
});
