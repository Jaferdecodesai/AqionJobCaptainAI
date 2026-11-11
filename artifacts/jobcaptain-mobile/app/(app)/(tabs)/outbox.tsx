import React, { useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, RefreshControl, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { useGetEmailStats, useListEmails, type EmailSummary } from '@workspace/api-client-react';
import { Banner, Button, Card, Chip, CompanyAvatar, Display, EmptyState, IconButton, T, useTabBarSpace, useTopInset } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { maskEmail, timeAgo } from '@/lib/api';
import { useSecurity } from '@/lib/security';
import { fonts } from '@/constants/colors';

type Filter = 'all' | 'sent' | 'draft';

export default function OutboxScreen() {
  const colors = useColors();
  const top = useTopInset();
  const bottom = useTabBarSpace();
  const { showcase, setShowcase } = useSecurity();
  const emails = useListEmails();
  const stats = useGetEmailStats();
  const [filter, setFilter] = useState<Filter>('all');
  const [shareOpen, setShareOpen] = useState<boolean>(false);

  const submitted = (e: EmailSummary) => e.stage === 'submitted' || e.stage === 'sent_by_jobcaptain';
  const list = (emails.data ?? []).filter((e) => (filter === 'all' ? true : filter === 'sent' ? submitted(e) : !submitted(e)));
  const st = stats.data;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: top + 12, paddingBottom: bottom, paddingHorizontal: 20 }}
        refreshControl={
          <RefreshControl
            refreshing={emails.isRefetching}
            onRefresh={() => {
              void emails.refetch();
              void stats.refetch();
            }}
            tintColor={colors.accent}
          />
        }
      >
        <View style={styles.header}>
          <Display size={32} style={{ flex: 1 }}>
            Drafts
          </Display>
          <IconButton
            testID="toggle-showcase"
            icon={showcase ? 'eye-off' : 'eye'}
            onPress={() => setShowcase(!showcase)}
            tint={showcase ? colors.accent : colors.foreground}
          />
          <IconButton testID="share-outbox" icon="share" onPress={() => setShareOpen(true)} />
          <IconButton testID="new-email" icon="plus" onPress={() => router.push('/new-post')} bg={colors.primary} tint="#FFFFFF" />
        </View>

        {showcase && (
          <View style={{ marginTop: 12 }}>
            <Banner tone="lime" text="Showcase mode is on. Recruiter addresses are hidden, so screenshots are safe to share." />
          </View>
        )}

        <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <BigStat value={st?.sent ?? 0} label="sent" accent />
          <View style={[styles.vr, { backgroundColor: colors.border }]} />
          <BigStat value={st?.companies ?? 0} label="companies" />
          <View style={[styles.vr, { backgroundColor: colors.border }]} />
          <BigStat value={st?.sentThisWeek ?? 0} label="this week" />
        </View>
        {st && (
          <T size={12} color={colors.mutedForeground} style={{ marginTop: 8, textAlign: 'center' }}>
            {st.autoAvailable
              ? `Automatic sends today: ${st.sentToday} of ${st.dailyLimit}`
              : 'Automatic sending is not switched on yet. Send from your own email in one tap.'}
          </T>
        )}

        <View style={styles.filters}>
          {(['all', 'sent', 'draft'] as const).map((f) => (
            <Pressable
              key={f}
              testID={`filter-${f}`}
              onPress={() => setFilter(f)}
              style={[styles.filter, { borderColor: filter === f ? colors.accent : colors.border, backgroundColor: filter === f ? 'rgba(198,255,61,0.1)' : 'transparent' }]}
            >
              <T size={13} weight="semibold" color={filter === f ? colors.accent : colors.mutedForeground}>
                {f === 'all' ? 'All' : f === 'sent' ? 'Sent' : 'Drafts'}
              </T>
            </Pressable>
          ))}
        </View>

        {list.length === 0 ? (
          <EmptyState
            icon="send"
            title={emails.isLoading ? 'Loading…' : 'No emails here yet'}
            body={emails.isLoading ? undefined : 'Approve a match or paste a hiring post. Each email carries a tailored cover letter and CV.'}
          />
        ) : (
          <View style={{ gap: 10 }}>
            {list.map((e) => (
              <EmailRow key={e.id} email={e} masked={showcase} />
            ))}
          </View>
        )}
      </ScrollView>

      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} sent={st?.sent ?? 0} companies={st?.companies ?? 0} week={st?.sentThisWeek ?? 0} recent={(emails.data ?? []).filter((e) => e.status === 'sent').slice(0, 3)} />
    </View>
  );
}

function BigStat({ value, label, accent }: { value: number; label: string; accent?: boolean }) {
  const colors = useColors();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <T weight="bold" size={30} color={accent ? colors.accent : colors.foreground} style={{ lineHeight: 36 }}>
        {value}
      </T>
      <T size={12} color={colors.mutedForeground}>
        {label}
      </T>
    </View>
  );
}

function EmailRow({ email: e, masked }: { email: EmailSummary; masked: boolean }) {
  const colors = useColors();
  const tone = e.stage === 'submitted' || e.stage === 'sent_by_jobcaptain' ? 'lime' : e.stage === 'failed' ? 'danger' : e.stage === 'provider_draft' ? 'violet' : 'neutral';
  const label = e.stage === 'provider_draft' ? (e.mailboxProvider === 'outlook' ? 'Outlook draft' : 'Gmail draft') : e.stage === 'submitted' ? 'Submitted by you' : e.stage === 'sent_by_jobcaptain' ? 'Sent by JobCaptain' : e.stage === 'failed' ? 'Save failed' : 'Local draft';
  return (
    <Card onPress={() => router.push(`/email/${e.id}`)} testID={`email-row-${e.id}`}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <CompanyAvatar name={e.company} size={40} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <T weight="semibold" numberOfLines={1} style={{ flex: 1 }}>
              {e.company ?? e.role}
            </T>
            <T size={12} color={colors.mutedForeground}>
              {timeAgo(e.sentAt ?? e.createdAt)}
            </T>
          </View>
          <T size={13} color={colors.mutedForeground} numberOfLines={1}>
            To {masked ? maskEmail(e.toEmail) : e.toEmail}
          </T>
          <T size={14} numberOfLines={1} style={{ marginTop: 4 }}>
            {e.subject}
          </T>
          <T size={13} color={colors.mutedForeground} numberOfLines={2}>
            {e.preview}
          </T>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            <Chip label={label} tone={tone} icon={e.status === 'sent' ? 'check' : undefined} />
            <Chip label={e.attachmentName} icon="paperclip" />
          </View>
        </View>
      </View>
    </Card>
  );
}

function ShareSheet({
  open,
  onClose,
  sent,
  companies,
  week,
  recent,
}: {
  open: boolean;
  onClose: () => void;
  sent: number;
  companies: number;
  week: number;
  recent: EmailSummary[];
}) {
  const colors = useColors();
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [problem, setProblem] = useState<string | null>(null);

  const share = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const text = `My AI job agent JobCaptain has sent ${sent} tailored applications to ${companies} companies${week ? ` (${week} this week)` : ''}.`;
      if (Platform.OS === 'web') {
        await Share.share({ message: text });
      } else {
        const uri = await captureRef(ref, { format: 'png', quality: 1 });
        if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your JobCaptain stats' });
        else await Share.share({ message: text });
      }
    } catch {
      setProblem('Sharing was cancelled or is not available on this device.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={open} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBg}>
        <View style={[styles.sheet, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
            <T weight="semibold" size={17} style={{ flex: 1 }}>
              Show off your hunt
            </T>
            <IconButton icon="x" onPress={onClose} testID="close-share" />
          </View>

          <View ref={ref} collapsable={false} style={{ borderRadius: 24, overflow: 'hidden' }}>
            <LinearGradient colors={['#1E1236', '#0B0A10']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.shareCard}>
              <Image source={require('@/assets/images/emblem.png')} style={{ width: 72, height: 72 }} resizeMode="contain" accessibilityLabel="JobCaptain" />
              <T weight="semibold" size={22}>JobCaptain</T>
              <T size={72} weight="bold" color={colors.accent} style={{ lineHeight: 80, fontFamily: fonts.display }}>
                {sent}
              </T>
              <T weight="semibold" size={16}>
                applications recorded as sent
              </T>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                <Chip label={`${companies} companies`} tone="violet" />
                <Chip label={`${week} this week`} tone="lime" />
              </View>
              <View style={{ marginTop: 16, gap: 6, alignSelf: 'stretch' }}>
                {recent.map((e) => (
                  <View key={e.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <Feather name="check-circle" size={14} color={colors.accent} />
                    <T size={13} numberOfLines={1} style={{ flex: 1 }}>
                      {e.role}
                      {e.company ? ` · ${e.company}` : ''}
                    </T>
                  </View>
                ))}
              </View>
              <T size={11} color={colors.mutedForeground} style={{ marginTop: 16 }}>
                Every email had a tailored cover letter and CV.
              </T>
            </LinearGradient>
          </View>

          {problem && (
            <View style={{ marginTop: 12 }}>
              <Banner text={problem} />
            </View>
          )}
          <Button testID="share-card" label="Share" icon="share-2" variant="accent" onPress={share} loading={busy} style={{ marginTop: 16 }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statsCard: { flexDirection: 'row', marginTop: 16, borderRadius: 22, borderWidth: 1, paddingVertical: 18 },
  vr: { width: 1, marginVertical: 4 },
  filters: { flexDirection: 'row', gap: 8, marginTop: 20, marginBottom: 14 },
  filter: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, padding: 20, paddingBottom: 40 },
  shareCard: { padding: 22, alignItems: 'center' },
});
