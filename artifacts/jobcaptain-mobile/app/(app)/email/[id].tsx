import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as MailComposer from 'expo-mail-composer';
import * as Sharing from 'expo-sharing';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@clerk/expo';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetEmailQueryKey,
  getGetEmailStatsQueryKey,
  getListEmailsQueryKey,
  useDeleteEmail,
  useGetEmail,
  useGetEmailStats,
  useListMailboxes,
  useMarkEmailSent,
  useSaveEmailProviderDraft,
  useSendEmail,
  useUpdateEmail,
} from '@workspace/api-client-react';
import { Banner, Button, Card, Chip, EmptyState, T, tap } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { downloadCvPdf, errorMessage, maskEmail } from '@/lib/api';
import { useSecurity } from '@/lib/security';
import { fonts } from '@/constants/colors';

export default function EmailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { getToken } = useAuth();
  const { showcase } = useSecurity();
  const { id } = useLocalSearchParams<{ id: string }>();
  const emailId = Number(id);
  const email = useGetEmail(emailId, { query: { enabled: Number.isFinite(emailId), queryKey: getGetEmailQueryKey(emailId) } });
  const stats = useGetEmailStats();
  const update = useUpdateEmail();
  const send = useSendEmail();
  const markSent = useMarkEmailSent();
  const mailboxes = useListMailboxes();
  const saveDraft = useSaveEmailProviderDraft();
  const remove = useDeleteEmail();

  const [subject, setSubject] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [problem, setProblem] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [askConfirm, setAskConfirm] = useState<boolean>(false);
  const [working, setWorking] = useState<'own' | 'cv' | null>(null);

  const e = email.data;
  useEffect(() => {
    if (e) {
      setSubject(e.subject);
      setBody(e.body);
    }
  }, [e?.id, e?.subject, e?.body]);

  if (!e) return <EmptyState icon="loader" title={email.isError ? 'Could not load this email' : 'Loading…'} />;

  const isDraft = e.stage !== 'submitted' && e.stage !== 'sent_by_jobcaptain';
  const dirty = subject !== e.subject || body !== e.body;
  const autoAvailable = stats.data?.autoAvailable ?? false;
  const to = showcase ? maskEmail(e.toEmail) : e.toEmail;

  const refreshAll = () => {
    void qc.invalidateQueries({ queryKey: getGetEmailQueryKey(emailId) });
    void qc.invalidateQueries({ queryKey: getListEmailsQueryKey() });
    void qc.invalidateQueries({ queryKey: getGetEmailStatsQueryKey() });
  };

  /** Saves edits first so whatever is sent matches what the user sees. */
  const saveIfDirty = async () => {
    if (!dirty) return;
    await update.mutateAsync({ id: emailId, data: { subject: subject.trim(), body: body.trim() } });
  };

  const sendAuto = async () => {
    setProblem(null);
    try {
      await saveIfDirty();
      await send.mutateAsync({ id: emailId });
      tap('success');
      setSuccess('Sent. The recruiter got your cover letter and tailored CV. Replies come straight to your inbox.');
      refreshAll();
    } catch (err) {
      setProblem(errorMessage(err));
      refreshAll();
    }
  };

  const sendOwn = async () => {
    setProblem(null);
    setWorking('own');
    try {
      await saveIfDirty();
      const subj = subject.trim();
      const text = body.trim();
      if (Platform.OS !== 'web' && (await MailComposer.isAvailableAsync())) {
        const uri = await downloadCvPdf(emailId, e.attachmentName, await getToken());
        const res = await MailComposer.composeAsync({ recipients: [e.toEmail], subject: subj, body: text, attachments: [uri] });
        if (res.status === MailComposer.MailComposerStatus.SENT) {
          await markSent.mutateAsync({ id: emailId });
          tap('success');
          setSuccess('Logged in your outbox as sent from your email.');
          refreshAll();
        } else if (res.status !== MailComposer.MailComposerStatus.CANCELLED) {
          setAskConfirm(true);
        }
      } else {
        await Linking.openURL(`mailto:${encodeURIComponent(e.toEmail)}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(text)}`);
        setProblem('Your mail app opened without the CV. Use "View tailored CV" below to save it and attach it.');
        setAskConfirm(true);
      }
    } catch (err) {
      setProblem(errorMessage(err, err instanceof Error ? err.message : 'Could not open your mail app.'));
    } finally {
      setWorking(null);
    }
  };

  const confirmSent = async () => {
    try {
      await markSent.mutateAsync({ id: emailId });
      tap('success');
      setAskConfirm(false);
      setSuccess('Logged in your outbox as sent from your email.');
      refreshAll();
    } catch (err) {
      setProblem(errorMessage(err));
    }
  };

  const viewCv = async () => {
    setProblem(null);
    setWorking('cv');
    try {
      const uri = await downloadCvPdf(emailId, e.attachmentName, await getToken());
      if (Platform.OS === 'web') {
        window.open(uri, '_blank');
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: e.attachmentName });
      }
    } catch {
      setProblem('Could not open the CV. Check your connection and try again.');
    } finally {
      setWorking(null);
    }
  };

  const discard = () => {
    remove.mutate(
      { id: emailId },
      {
        onSuccess: () => {
          void qc.invalidateQueries({ queryKey: getListEmailsQueryKey() });
          void qc.invalidateQueries({ queryKey: getGetEmailStatsQueryKey() });
          router.back();
        },
        onError: (err) => setProblem(errorMessage(err)),
      },
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          {isDraft ? (
            <Chip
              label={e.stage === 'provider_draft' ? (e.mailboxProvider === 'outlook' ? 'In Outlook Drafts' : 'In Gmail Drafts') : e.stage === 'failed' ? 'Save failed' : 'Local draft'}
              tone={e.stage === 'failed' ? 'danger' : 'violet'}
            />
          ) : (
            <Chip label={e.stage === 'sent_by_jobcaptain' ? 'Sent by Aqion JobHunter AI' : 'Submitted by you'} tone="lime" icon="check" />
          )}
          {e.sentAt && (
            <T size={12} color={colors.mutedForeground}>
              {new Date(e.sentAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
            </T>
          )}
        </View>

        {success && (
          <View style={{ marginBottom: 12 }}>
            <Banner tone="lime" text={success} />
          </View>
        )}
        {problem && (
          <View style={{ marginBottom: 12 }}>
            <Banner text={problem} />
          </View>
        )}
        {e.error && isDraft && !problem && (
          <View style={{ marginBottom: 12 }}>
            <Banner text={e.error} />
          </View>
        )}

        <Card style={{ padding: 0 }}>
          <HeaderLine label="From" value={e.mode === 'own_email' ? 'You' : e.fromName} />
          <HeaderLine label="To" value={to} />
          <HeaderLine label="Reply" value={showcase ? 'your inbox' : e.replyTo ?? 'your inbox'} />
          <View style={[styles.hl, { borderBottomColor: colors.border }]}>
            <T size={13} color={colors.mutedForeground} style={styles.hlLabel}>
              Subject
            </T>
            {isDraft ? (
              <TextInput
                testID="email-subject"
                value={subject}
                onChangeText={setSubject}
                maxLength={160}
                style={[styles.subject, { color: colors.foreground }]}
              />
            ) : (
              <T weight="semibold" style={{ flex: 1 }}>
                {e.subject}
              </T>
            )}
          </View>
          <View style={{ padding: 16 }}>
            {isDraft ? (
              <TextInput
                testID="email-body"
                value={body}
                onChangeText={setBody}
                multiline
                maxLength={6000}
                textAlignVertical="top"
                style={[styles.body, { color: colors.foreground }]}
              />
            ) : (
              <T size={15} style={{ lineHeight: 23 }}>
                {e.body}
              </T>
            )}
          </View>
        </Card>

        <Pressable
          testID="view-cv"
          onPress={viewCv}
          style={({ pressed }) => [styles.attach, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
        >
          <View style={[styles.pdf, { backgroundColor: colors.destructive }]}>
            <T weight="bold" size={11} color="#FFFFFF">
              PDF
            </T>
          </View>
          <View style={{ flex: 1 }}>
            <T weight="semibold" numberOfLines={1}>
              {e.attachmentName}
            </T>
            <T size={12} color={colors.mutedForeground} numberOfLines={1}>
              Tailored for {e.role}
              {e.company ? ` at ${e.company}` : ''} · {e.cv.experience.length} roles · {e.cv.skills.length} skills
            </T>
          </View>
          <Feather name={working === 'cv' ? 'loader' : 'eye'} size={18} color={colors.accent} />
        </Pressable>
        <T size={12} color={colors.mutedForeground} style={{ marginTop: 6 }}>
          Only real experience from your CV. The Captain reorders and rewords; it never invents.
        </T>

        {isDraft && (
          <Pressable onPress={discard} style={{ alignSelf: 'center', marginTop: 24 }} testID="discard-draft">
            <T size={14} color={colors.destructive} weight="medium">
              Discard draft
            </T>
          </Pressable>
        )}
      </ScrollView>

      {isDraft && (
        <View style={[styles.bar, { paddingBottom: (Platform.OS === 'web' ? 34 : insets.bottom) + 12, backgroundColor: colors.card, borderTopColor: colors.border }]}>
          {askConfirm ? (
            <View style={{ gap: 10 }}>
              <T weight="semibold" style={{ textAlign: 'center' }}>
                Did the email go out?
              </T>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button label="Not yet" variant="outline" small style={{ flex: 1 }} onPress={() => setAskConfirm(false)} />
                <Button label="Yes, sent" variant="accent" small style={{ flex: 1 }} onPress={confirmSent} loading={markSent.isPending} testID="confirm-sent" />
              </View>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <Button
                testID="save-gmail"
                label="Save to Gmail Drafts"
                icon="inbox"
                onPress={() => saveDraft.mutate({ id: emailId, data: { provider: 'gmail' } }, { onSuccess: () => { setSuccess('Saved in Gmail Drafts. It was not sent.'); setProblem(null); void email.refetch(); }, onError: (err) => setProblem(errorMessage(err)) })}
                loading={saveDraft.isPending}
                disabled={!mailboxes.data?.some((row) => row.provider === 'gmail' && row.canCreateDrafts)}
              />
              <Button
                testID="save-outlook"
                label="Save to Outlook Drafts"
                icon="inbox"
                variant="outline"
                onPress={() => saveDraft.mutate({ id: emailId, data: { provider: 'outlook' } }, { onSuccess: () => { setSuccess('Saved in Outlook Drafts. It was not sent.'); setProblem(null); void email.refetch(); }, onError: (err) => setProblem(errorMessage(err)) })}
                loading={saveDraft.isPending}
                disabled={!mailboxes.data?.some((row) => row.provider === 'outlook' && row.canCreateDrafts)}
              />
              <Button
                testID="send-auto"
                label={autoAvailable ? 'Send now' : 'Automatic sending coming soon'}
                icon="zap"
                variant="accent"
                onPress={sendAuto}
                loading={send.isPending || update.isPending}
                disabled={!autoAvailable || !subject.trim() || !body.trim()}
              />
              <Button
                testID="send-own"
                label="Send from my email"
                icon="mail"
                variant="ghost"
                onPress={sendOwn}
                loading={working === 'own'}
                disabled={!subject.trim() || !body.trim()}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

function HeaderLine({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={[styles.hl, { borderBottomColor: colors.border }]}>
      <T size={13} color={colors.mutedForeground} style={styles.hlLabel}>
        {label}
      </T>
      <T size={14} numberOfLines={1} style={{ flex: 1 }}>
        {value}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  hl: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: 1, gap: 10 },
  hlLabel: { width: 54 },
  subject: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, padding: 0 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, minHeight: 260, padding: 0 },
  attach: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 12, marginTop: 14 },
  pdf: { width: 40, height: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  bar: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 12 },
});
