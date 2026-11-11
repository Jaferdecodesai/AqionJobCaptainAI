import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetInterviewSessionQueryKey,
  getListInterviewSessionsQueryKey,
  useDeleteInterviewSession,
  useGetInterviewSession,
  useUpdateInterviewProgress,
  type InterviewSession,
} from '@workspace/api-client-react';
import { Banner, Button, Card, Chip, IconButton, T, tap } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { errorMessage } from '@/lib/api';
import { confirmAction } from '@/lib/confirm';
import { fonts } from '@/constants/colors';

const CATS = ['All', 'Behavioral', 'Technical', 'Situational', 'Company', 'AI literacy', 'Closing'];

export default function InterviewPackScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  const q = useGetInterviewSession(id, { query: { enabled: Number.isFinite(id) && id > 0, queryKey: getGetInterviewSessionQueryKey(id) } });
  const update = useUpdateInterviewProgress();
  const del = useDeleteInterviewSession();
  const [cat, setCat] = useState<string>('All');
  const [todoOnly, setTodoOnly] = useState<boolean>(false);
  const [open, setOpen] = useState<number | null>(null);
  const [practiced, setPracticed] = useState<Set<number>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);
  const initFor = useRef<number | null>(null);
  const mutateRef = useRef(update.mutateAsync);
  mutateRef.current = update.mutateAsync;

  useEffect(() => {
    if (q.data && initFor.current !== id) {
      initFor.current = id;
      setPracticed(new Set(q.data.practicedQuestionIds));
    }
  }, [q.data, id]);

  const s = q.data;
  const visible = useMemo(
    () => (s?.questions ?? []).filter((x) => (cat === 'All' || x.category === cat) && (!todoOnly || !practiced.has(x.id))),
    [s, cat, todoOnly, practiced],
  );

  const toggle = (qid: number) => {
    tap();
    const prev = practiced;
    const next = new Set(prev);
    if (next.has(qid)) next.delete(qid);
    else next.add(qid);
    setPracticed(next);
    mutateRef
      .current({ id, data: { practicedQuestionIds: [...next].sort((a, b) => a - b) } })
      .then((upd) => {
        qc.setQueryData(getGetInterviewSessionQueryKey(id), upd);
        qc.setQueryData<InterviewSession[]>(getListInterviewSessionsQueryKey(), (old) => old?.map((x) => (x.id === id ? { ...x, practicedQuestionIds: upd.practicedQuestionIds } : x)));
      })
      .catch((e) => {
        setPracticed(prev);
        setProblem(errorMessage(e, 'Progress was not saved.'));
      });
  };

  const share = async () => {
    if (!s) return;
    const body = s.questions.map((x) => `${x.id}. [${x.category}] ${x.question}`).join('\n');
    try {
      await Share.share({ title: `Interview pack: ${s.role}`, message: `Interview practice: ${s.role}${s.company ? ` at ${s.company}` : ''}\n\n${body}` });
    } catch {
      /* user dismissed */
    }
  };

  const remove = () =>
    confirmAction('Delete this pack?', 'The 50 questions and your practice progress will be removed. This cannot be undone.', 'Delete', () => {
      del.mutate(
        { id },
        {
          onSuccess: () => {
            qc.setQueryData<InterviewSession[]>(getListInterviewSessionsQueryKey(), (old) => old?.filter((x) => x.id !== id));
            qc.removeQueries({ queryKey: getGetInterviewSessionQueryKey(id) });
            void qc.invalidateQueries({ queryKey: getListInterviewSessionsQueryKey() });
            router.back();
          },
          onError: (e) => setProblem(errorMessage(e, 'Could not delete.')),
        },
      );
    });

  const header = (
    <Stack.Screen
      options={{
        title: s?.role ?? 'Interview Coach',
        headerRight: () =>
          s ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <IconButton testID="button-share-pack" icon="share" onPress={share} />
              <IconButton testID="button-delete-pack" icon="trash-2" tint={colors.destructive} onPress={remove} />
            </View>
          ) : null,
      }}
    />
  );

  if (q.isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, gap: 12 }}>
        {header}
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ height: 90, borderRadius: 16, backgroundColor: colors.secondary }} />
        ))}
      </View>
    );
  }
  if (q.isError || !s) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, gap: 12 }}>
        {header}
        <Banner text={q.isError ? errorMessage(q.error, 'This pack could not load.') : 'This pack was not found.'} />
        <Button testID="button-retry-pack" label="Retry" icon="rotate-cw" variant="outline" onPress={() => q.refetch()} />
      </View>
    );
  }

  const rtl = s.language === 'Arabic';
  const align = rtl ? ('right' as const) : ('left' as const);
  const pct = practiced.size / s.questions.length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }}>
      {header}
      <Card>
        <T weight="semibold" size={20}>{s.role}</T>
        <T size={13} color={colors.mutedForeground}>
          {[s.company, s.location, s.language].filter(Boolean).join(' · ')}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
          <View style={[styles.track, { backgroundColor: colors.secondary }]}>
            <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: colors.accent }]} />
          </View>
          <T size={12} style={{ fontFamily: fonts.mono }}>
            {practiced.size}/{s.questions.length}
          </T>
        </View>
        {!!s.summary && <T size={14} style={{ marginTop: 12 }}>{s.summary}</T>}
      </Card>

      {(!!s.researchNote || s.sources.length > 0) && (
        <View style={[styles.research, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <T size={11} weight="semibold" color={colors.mutedForeground} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
            Interview trends · {new Date(s.researchedAt).toLocaleDateString()}
          </T>
          {!!s.researchNote && <T size={13} style={{ marginTop: 6 }}>{s.researchNote}</T>}
          {s.sources.map((src, i) => (
            <Pressable key={i} testID={`link-source-${i}`} onPress={() => void Linking.openURL(src.url)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
              <Feather name="external-link" size={12} color={colors.primary} />
              <T size={13} color={colors.primary} numberOfLines={1} style={{ flex: 1 }}>{src.title}</T>
            </Pressable>
          ))}
        </View>
      )}

      {problem && <View style={{ marginTop: 12 }}><Banner text={problem} /></View>}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 18, marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 6 }}>
        {CATS.map((c) => {
          const n = c === 'All' ? s.questions.length : s.questions.filter((x) => x.category === c).length;
          const on = cat === c;
          return (
            <Pressable key={c} testID={`filter-${c.replace(' ', '-').toLowerCase()}`} onPress={() => { tap(); setCat(c); }} style={[styles.pill, { backgroundColor: on ? colors.primary : colors.card, borderColor: on ? colors.primary : colors.border }]}>
              <T size={13} weight="medium" color={on ? colors.primaryForeground : colors.secondaryForeground}>{c} {n}</T>
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable testID="toggle-todo-only" onPress={() => setTodoOnly((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
        <Feather name={todoOnly ? 'check-square' : 'square'} size={16} color={colors.primary} />
        <T size={13}>Only questions I have not practiced</T>
      </Pressable>

      <View style={{ gap: 10, marginTop: 14 }}>
        {visible.length === 0 && <T size={13} color={colors.mutedForeground} style={{ textAlign: 'center', paddingVertical: 24 }}>No questions match these filters.</T>}
        {visible.map((x) => {
          const isOpen = open === x.id;
          const done = practiced.has(x.id);
          return (
            <Card key={x.id} style={{ borderColor: done ? '#BFE9CF' : colors.border }}>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable testID={`button-practice-${x.id}`} hitSlop={8} onPress={() => toggle(x.id)} style={[styles.check, { borderColor: done ? colors.accent : colors.input, backgroundColor: done ? colors.accent : 'transparent' }]}>
                  {done && <Feather name="check" size={14} color="#FFFFFF" />}
                </Pressable>
                <Pressable testID={`button-expand-${x.id}`} style={{ flex: 1 }} onPress={() => { tap(); setOpen(isOpen ? null : x.id); }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6, alignItems: 'center' }}>
                    <T size={11} color={colors.mutedForeground} style={{ fontFamily: fonts.mono }}>Q{String(x.id).padStart(2, '0')}</T>
                    <Chip label={x.category} />
                    <Chip label={x.difficulty} tone={x.difficulty === 'Advanced' ? 'warn' : x.difficulty === 'Foundation' ? 'lime' : 'violet'} />
                  </View>
                  <T size={15} style={{ textAlign: align }} color={done ? colors.mutedForeground : colors.foreground}>{x.question}</T>
                </Pressable>
              </View>
              {isOpen && (
                <View style={{ marginTop: 14, gap: 10 }}>
                  <View>
                    <T size={11} weight="semibold" color={colors.mutedForeground} style={styles.label}>Why they ask</T>
                    <T size={14} style={{ textAlign: align }}>{x.whyAsked}</T>
                  </View>
                  <View style={[styles.guide, { backgroundColor: colors.primarySoft }]}>
                    <T size={11} weight="semibold" color={colors.primaryDeep} style={styles.label}>Answer guide</T>
                    <T size={14} color={colors.primaryDeep} style={{ textAlign: align }}>{x.answerGuide}</T>
                  </View>
                  <View>
                    <T size={11} weight="semibold" color={colors.mutedForeground} style={styles.label}>Likely follow-up</T>
                    <T size={14} style={{ textAlign: align }}>{x.followUp}</T>
                  </View>
                </View>
              )}
            </Card>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  research: { marginTop: 12, padding: 14, borderRadius: 14, borderWidth: 1 },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  check: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  guide: { padding: 12, borderRadius: 12 },
  label: { textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 3 },
});
