import React, { useEffect, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetInterviewSessionQueryKey,
  getListInterviewSessionsQueryKey,
  useCreateInterviewSession,
  useListInterviewSessions,
  type InterviewSession,
  type InterviewSessionInputLanguage,
} from '@workspace/api-client-react';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { Banner, Button, Card, Display, EmptyState, SectionLabel, T, tap, useTabBarSpace, useTopInset } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { errorMessage } from '@/lib/api';
import { fonts } from '@/constants/colors';

const LANGS: InterviewSessionInputLanguage[] = ['English', 'Arabic', 'Hindi', 'French', 'Spanish'];
const STEPS = ['Reading the role and description', 'Researching current interview practice', 'Writing 50 questions in six categories', 'Adding answer guides and follow-ups', 'Saving your pack'];

function useElapsed(active: boolean) {
  const [s, setS] = useState<number>(0);
  useEffect(() => {
    if (!active) {
      setS(0);
      return;
    }
    const t = setInterval(() => setS((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [active]);
  return s;
}

export default function InterviewCoachScreen() {
  const colors = useColors();
  const top = useTopInset();
  const bottom = useTabBarSpace();
  const qc = useQueryClient();
  const list = useListInterviewSessions();
  const create = useCreateInterviewSession();
  const [formOpen, setFormOpen] = useState<boolean>(false);
  const [role, setRole] = useState<string>('');
  const [company, setCompany] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [language, setLanguage] = useState<InterviewSessionInputLanguage>('English');
  const [jd, setJd] = useState<string>('');
  const [problem, setProblem] = useState<string | null>(null);
  const elapsed = useElapsed(create.isPending);

  const sessions = list.data ?? [];
  const showForm = formOpen || (!list.isLoading && !list.isError && sessions.length === 0);
  const roleOk = role.trim().length >= 2 && role.trim().length <= 160;
  const jdOk = jd.trim().length >= 50 && jd.trim().length <= 16000;

  const submit = async () => {
    setProblem(null);
    try {
      const s = await create.mutateAsync({
        data: {
          role: role.trim(),
          jobDescription: jd.trim(),
          ...(company.trim() ? { company: company.trim() } : {}),
          ...(location.trim() ? { location: location.trim() } : {}),
          language,
        },
      });
      tap('success');
      qc.setQueryData<InterviewSession[]>(getListInterviewSessionsQueryKey(), (old) => (old ? [s, ...old.filter((x) => x.id !== s.id)] : old));
      qc.setQueryData(getGetInterviewSessionQueryKey(s.id), s);
      void qc.invalidateQueries({ queryKey: getListInterviewSessionsQueryKey() });
      setRole('');
      setCompany('');
      setLocation('');
      setJd('');
      setFormOpen(false);
      router.push(`/interview/${s.id}`);
    } catch (e) {
      setProblem(errorMessage(e, 'The pack could not be generated. Nothing was saved. Try again.'));
    }
  };

  const input = [styles.input, { backgroundColor: colors.card, borderColor: colors.input, color: colors.foreground, fontFamily: fonts.regular }];
  const stepIdx = Math.min(STEPS.length - 1, Math.floor(elapsed / 22));

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: top + 16, paddingBottom: bottom, paddingHorizontal: 20 }}
      bottomOffset={24}
      refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} tintColor={colors.primary} />}
    >
      <T size={12} weight="medium" color={colors.mutedForeground} style={{ letterSpacing: 0.6, textTransform: 'uppercase' }}>
        Interview Coach
      </T>
      <Display size={30} style={{ marginTop: 6 }}>
        Walk in already rehearsed
      </Display>
      <T size={14} color={colors.mutedForeground} style={{ marginTop: 8 }}>
        Paste a job description. Aqion JobHunter AI researches how the role is interviewed now and writes 50 questions with answer guides.
      </T>

      {create.isPending ? (
        <Card style={{ marginTop: 20 }} testID="card-generating">
          <T weight="semibold" size={16}>Building your pack for {role.trim()}</T>
          <T size={13} color={colors.mutedForeground} style={{ marginTop: 2 }}>
            Live web research runs first. Usually 1 to 3 minutes.
          </T>
          <View style={{ marginTop: 16, gap: 10 }}>
            {STEPS.map((s, i) => (
              <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: i <= stepIdx ? 1 : 0.35 }}>
                {i < stepIdx ? (
                  <Feather name="check" size={14} color={colors.accent} />
                ) : (
                  <View style={{ width: 8, height: 8, borderRadius: 4, marginHorizontal: 3, backgroundColor: i === stepIdx ? colors.primary : colors.border }} />
                )}
                <T size={13}>{s}</T>
              </View>
            ))}
          </View>
          <T size={12} color={colors.mutedForeground} style={{ marginTop: 14, fontFamily: fonts.mono }}>
            {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')} elapsed · keep the app open
          </T>
        </Card>
      ) : showForm ? (
        <Card style={{ marginTop: 20, gap: 12 }} testID="form-new-pack">
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T weight="semibold" size={16} style={{ flex: 1 }}>New preparation pack</T>
            {sessions.length > 0 && (
              <Pressable onPress={() => setFormOpen(false)} hitSlop={10} testID="button-close-form">
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </Pressable>
            )}
          </View>
          <TextInput testID="input-role" style={input} value={role} onChangeText={setRole} maxLength={160} placeholder="Role, e.g. Senior Accountant" placeholderTextColor={colors.mutedForeground} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput testID="input-company" style={[input, { flex: 1 }]} value={company} onChangeText={setCompany} maxLength={160} placeholder="Company (optional)" placeholderTextColor={colors.mutedForeground} />
            <TextInput testID="input-location" style={[input, { flex: 1 }]} value={location} onChangeText={setLocation} maxLength={160} placeholder="Location (optional)" placeholderTextColor={colors.mutedForeground} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {LANGS.map((l) => (
              <Pressable
                key={l}
                testID={`lang-${l.toLowerCase()}`}
                onPress={() => {
                  tap();
                  setLanguage(l);
                }}
                style={[styles.pill, { borderColor: language === l ? colors.primary : colors.border, backgroundColor: language === l ? colors.primarySoft : colors.card }]}
              >
                <T size={13} weight={language === l ? 'semibold' : 'regular'} color={language === l ? colors.primaryDeep : colors.secondaryForeground}>{l}</T>
              </Pressable>
            ))}
          </View>
          <TextInput
            testID="input-job-description"
            style={[input, { minHeight: 160, textAlignVertical: 'top', paddingTop: 12 }]}
            value={jd}
            onChangeText={setJd}
            maxLength={16000}
            multiline
            placeholder="Paste the full job description (at least 50 characters)"
            placeholderTextColor={colors.mutedForeground}
          />
          <T size={12} color={jd.length > 0 && !jdOk ? colors.warning : colors.mutedForeground} style={{ fontFamily: fonts.mono }}>
            {jd.trim().length} / 16000 · minimum 50
          </T>
          {problem && (
            <View style={{ gap: 8 }}>
              <Banner text={problem} />
              <Button testID="button-retry-create" label="Try again" icon="rotate-cw" variant="outline" small onPress={submit} disabled={!roleOk || !jdOk} />
            </View>
          )}
          <Button testID="button-generate-pack" label="Generate 50 questions" icon="arrow-right" onPress={submit} disabled={!roleOk || !jdOk} />
          <T size={12} color={colors.mutedForeground}>
            Answer guides point you to your own real examples. They never script experience you do not have.
          </T>
        </Card>
      ) : (
        <Button testID="button-new-pack" label="New preparation pack" icon="plus" onPress={() => setFormOpen(true)} style={{ marginTop: 20 }} />
      )}

      <SectionLabel>Saved packs</SectionLabel>
      {list.isLoading ? (
        <View style={{ gap: 10 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.skel, { backgroundColor: colors.secondary }]} />
          ))}
        </View>
      ) : list.isError ? (
        <View style={{ gap: 10 }}>
          <Banner text={errorMessage(list.error, 'Packs could not load.')} />
          <Button testID="button-retry-list" label="Retry" icon="rotate-cw" variant="outline" small onPress={() => list.refetch()} />
        </View>
      ) : sessions.length === 0 ? (
        <EmptyState icon="mic" title="No packs yet" body="Your first pack appears here with practice progress you can come back to." />
      ) : (
        <View style={{ gap: 10 }}>
          {sessions.map((s) => {
            const pct = s.questions.length ? s.practicedQuestionIds.length / s.questions.length : 0;
            return (
              <Card key={s.id} testID={`card-pack-${s.id}`} onPress={() => router.push(`/interview/${s.id}`)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <T weight="semibold" numberOfLines={1}>{s.role}</T>
                    <T size={12} color={colors.mutedForeground} numberOfLines={1}>
                      {[s.company, s.language, new Date(s.createdAt).toLocaleDateString()].filter(Boolean).join(' · ')}
                    </T>
                  </View>
                  <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
                  <View style={[styles.track, { backgroundColor: colors.secondary }]}>
                    <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: colors.accent }]} />
                  </View>
                  <T size={11} color={colors.mutedForeground} style={{ fontFamily: fonts.mono }}>
                    {s.practicedQuestionIds.length}/{s.questions.length}
                  </T>
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 48, fontSize: 15 },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  skel: { height: 76, borderRadius: 16 },
  track: { flex: 1, height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3 },
});
