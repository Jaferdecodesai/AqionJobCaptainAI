import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetEmailStatsQueryKey,
  getListEmailsQueryKey,
  useCreateEmail,
  useCreateOutreach,
  type Outreach,
} from '@workspace/api-client-react';
import { Banner, Button, Card, Chip, ScoreBadge, T, tap } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { errorMessage } from '@/lib/api';
import { isLowFitOutreach, LOW_FIT_NOTE } from '@/lib/fit';
import { fonts } from '@/constants/colors';

export default function NewPostScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const createOutreach = useCreateOutreach();
  const createEmail = useCreateEmail();
  const [text, setText] = useState<string>('');
  const [post, setPost] = useState<Outreach | null>(null);
  const [toEmail, setToEmail] = useState<string>('');
  const [problem, setProblem] = useState<string | null>(null);

  const paste = async () => {
    const t = await Clipboard.getStringAsync();
    if (t) setText(t);
  };

  const analyse = () => {
    setProblem(null);
    createOutreach.mutate(
      { data: { kind: 'hiring_post', text: text.trim() } },
      {
        onSuccess: (o) => {
          setPost(o);
          setToEmail(o.contactEmail ?? '');
        },
        onError: (e) => setProblem(errorMessage(e)),
      },
    );
  };

  const writeEmail = () => {
    if (!post) return;
    setProblem(null);
    createEmail.mutate(
      { data: { outreachId: post.id, ...(toEmail.trim() ? { toEmail: toEmail.trim() } : {}) } },
      {
        onSuccess: (email) => {
          tap('success');
          void qc.invalidateQueries({ queryKey: getListEmailsQueryKey() });
          void qc.invalidateQueries({ queryKey: getGetEmailStatsQueryKey() });
          router.replace(`/email/${email.id}`);
        },
        onError: (e) => setProblem(errorMessage(e)),
      },
    );
  };

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail.trim());
  const lowFit = post ? isLowFitOutreach(post.score, post.scoreScale) : false;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 14 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {!post ? (
        <>
          <T color={colors.mutedForeground}>
            Copy a hiring post from LinkedIn, X, WhatsApp or anywhere. The Captain checks your fit, finds the email address and writes to the recruiter.
          </T>
          <TextInput
            testID="post-text"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={20000}
            placeholder="We're hiring a Senior Product Designer in Dubai… send your CV to jobs@company.com"
            placeholderTextColor={colors.mutedForeground}
            textAlignVertical="top"
            style={[styles.area, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
          />
          <Button label="Paste from clipboard" icon="clipboard" variant="ghost" onPress={paste} testID="paste-clipboard" />
          {problem && <Banner text={problem} />}
          <Button
            testID="analyse-post"
            label={createOutreach.isPending ? 'Reading the post…' : 'Check my fit'}
            icon="zap"
            onPress={analyse}
            loading={createOutreach.isPending}
            disabled={text.trim().length < 40}
          />
          {text.trim().length > 0 && text.trim().length < 40 && (
            <T size={12} color={colors.mutedForeground}>
              Paste the full post. It needs at least 40 characters.
            </T>
          )}
        </>
      ) : (
        <>
          <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <ScoreBadge score={Math.round((post.score / post.scoreScale) * 100)} size={58} />
            <View style={{ flex: 1 }}>
              <T weight="bold" size={18}>
                {post.role}
              </T>
              {post.company && (
                <T size={14} color={colors.mutedForeground}>
                  {post.company}
                </T>
              )}
            </View>
          </Card>
          <T>{post.verdict}</T>
          {lowFit && (
            <T size={13} color={colors.mutedForeground}>
              {LOW_FIT_NOTE}
            </T>
          )}
          {post.flags.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {post.flags.map((f, i) => (
                <Chip key={i} label={f} tone="warn" icon="alert-triangle" />
              ))}
            </View>
          )}
          <Card style={{ gap: 12 }}>
              <T weight="semibold">Send to</T>
              <TextInput
                testID="post-recruiter-email"
                value={toEmail}
                onChangeText={setToEmail}
                placeholder="recruiter@company.com"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
                keyboardType="email-address"
                style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.foreground }]}
              />
              {!post.contactEmail && (
                <T size={12} color={colors.mutedForeground}>
                  No address in the post. Add the recruiter's email.
                </T>
              )}
              {problem && <Banner text={problem} />}
              <Button
                testID="post-write-email"
                label={createEmail.isPending ? 'Tailoring your CV…' : 'Write the email'}
                icon="edit-3"
                variant="accent"
                onPress={writeEmail}
                loading={createEmail.isPending}
                disabled={!validEmail}
              />
            </Card>
          <Button label="Paste a different post" variant="outline" onPress={() => { setPost(null); setText(''); setProblem(null); }} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  area: { minHeight: 220, borderRadius: 18, borderWidth: 1, padding: 16, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  input: { height: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: 15 },
});
