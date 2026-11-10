import React, { useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetDashboardSummaryQueryKey,
  getListMatchesQueryKey,
  useApproveMatch,
  useGetProfile,
  useListMatches,
  useSkipMatch,
  useTailorMatch,
  type Match,
} from '@workspace/api-client-react';
import { Banner, Card, Chip, CompanyAvatar, Display, EmptyState, ScoreBadge, T, tap, useTabBarSpace, useTopInset } from '@/components/ui';
import { LowFitNote } from '@/components/LowFitNote';
import { useColors } from '@/hooks/useColors';
import { errorMessage } from '@/lib/api';
import { isLowFit } from '@/lib/fit';
import { fonts } from '@/constants/colors';

const SWIPE_OUT = 110;

export default function MatchesScreen() {
  const colors = useColors();
  const top = useTopInset();
  const bottom = useTabBarSpace();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'review' | 'approved'>('review');
  const fresh = useListMatches({ status: 'new' });
  const approved = useListMatches({ status: 'approved' });
  const approve = useApproveMatch();
  const skip = useSkipMatch();
  const tailor = useTailorMatch();
  const profile = useGetProfile();
  const minMatchScore = profile.data?.minMatchScore ?? 60;
  const [gone, setGone] = useState<Set<number>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);

  const deck = useMemo(
    () => [...(fresh.data ?? [])].filter((m) => !gone.has(m.id)).sort((a, b) => b.score - a.score),
    [fresh.data, gone],
  );

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: getListMatchesQueryKey() });
    void qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
  };

  const tailorApply = (m: Match) => {
    setProblem(null);
    tailor.mutate(
      { id: m.id },
      {
        onSuccess: () => {
          approve.mutate(
            { id: m.id },
            {
              onSuccess: () => {
                tap('success');
                setGone((prev) => new Set(prev).add(m.id));
                invalidate();
              },
              onError: (e) => setProblem(errorMessage(e)),
            },
          );
        },
        onError: (e) => setProblem(errorMessage(e)),
      },
    );
  };

  const decide = (m: Match, yes: boolean) => {
    setProblem(null);
    setGone((prev) => new Set(prev).add(m.id));
    const undo = (e: unknown) => {
      setGone((prev) => {
        const next = new Set(prev);
        next.delete(m.id);
        return next;
      });
      setProblem(errorMessage(e));
    };
    if (yes) {
      tap('success');
      approve.mutate({ id: m.id }, { onSuccess: invalidate, onError: undo });
    } else {
      tap('light');
      skip.mutate({ id: m.id, data: {} }, { onSuccess: invalidate, onError: undo });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: top + 12 }}>
      <View style={{ paddingHorizontal: 20 }}>
        <Display size={32}>Matches</Display>
        <View style={[styles.segment, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {(['review', 'approved'] as const).map((k) => (
            <Pressable
              key={k}
              testID={`tab-${k}`}
              onPress={() => setTab(k)}
              style={[styles.segBtn, tab === k && { backgroundColor: colors.secondary }]}
            >
              <T weight="semibold" size={14} color={tab === k ? colors.foreground : colors.mutedForeground}>
                {k === 'review' ? `To review${deck.length ? ` · ${deck.length}` : ''}` : 'Approved'}
              </T>
            </Pressable>
          ))}
        </View>
        {problem && <Banner text={problem} />}
      </View>

      {tab === 'review' ? (
        <View style={{ flex: 1, paddingBottom: bottom - 20 }}>
          {deck.length === 0 ? (
            <EmptyState
              icon="coffee"
              title={fresh.isLoading ? 'Loading matches…' : 'All caught up'}
              body={fresh.isLoading ? undefined : 'No jobs waiting. The Captain sweeps employers through the day and new matches show up here.'}
            />
          ) : (
            <>
              <View style={styles.deck}>
                {deck
                  .slice(0, 3)
                  .reverse()
                  .map((m, i, arr) => (
                    <SwipeCard
                      key={m.id}
                      match={m}
                      depth={arr.length - 1 - i}
                      lowFit={isLowFit(m.score, minMatchScore)}
                      pending={tailor.isPending || approve.isPending}
                      onTailorApply={() => tailorApply(m)}
                      onDecide={(yes) => decide(m, yes)}
                    />
                  ))}
              </View>
              <View style={styles.actions}>
                <Pressable
                  testID="skip-button"
                  onPress={() => decide(deck[0], false)}
                  style={({ pressed }) => [styles.round, { borderColor: colors.destructive, opacity: pressed ? 0.7 : 1 }]}
                >
                  <Feather name="x" size={28} color={colors.destructive} />
                </Pressable>
                <Pressable
                  testID="info-button"
                  onPress={() => router.push(`/match/${deck[0].id}`)}
                  style={({ pressed }) => [styles.roundSmall, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                >
                  <Feather name="info" size={20} color={colors.foreground} />
                </Pressable>
                <Pressable
                  testID="approve-button"
                  onPress={() => decide(deck[0], true)}
                  style={({ pressed }) => [styles.round, { borderColor: colors.accent, backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 }]}
                >
                  <Feather name="check" size={28} color={colors.accentForeground} />
                </Pressable>
              </View>
            </>
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: bottom, gap: 10 }}>
          {(approved.data ?? []).length === 0 ? (
            <EmptyState icon="check-square" title="No approvals yet" body="Swipe right on a job you like. It lands here, ready for a tailored email." />
          ) : (
            (approved.data ?? []).map((m) => (
              <Card key={m.id} onPress={() => router.push(`/match/${m.id}`)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <CompanyAvatar name={m.job.company} size={40} />
                <View style={{ flex: 1 }}>
                  <T weight="semibold" numberOfLines={1}>
                    {m.job.title}
                  </T>
                  <T size={13} color={colors.mutedForeground} numberOfLines={1}>
                    {m.job.company}
                  </T>
                </View>
                <ScoreBadge score={m.score} size={40} />
              </Card>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

function SwipeCard({
  match,
  depth,
  lowFit,
  pending,
  onTailorApply,
  onDecide,
}: {
  match: Match;
  depth: number;
  lowFit: boolean;
  pending: boolean;
  onTailorApply: () => void;
  onDecide: (yes: boolean) => void;
}) {
  const colors = useColors();
  const pos = useRef(new Animated.ValueXY()).current;
  const width = Dimensions.get('window').width;
  const isTop = depth === 0;

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8,
      onPanResponderMove: Animated.event([null, { dx: pos.x, dy: pos.y }], { useNativeDriver: false }),
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > SWIPE_OUT) {
          const yes = g.dx > 0;
          Animated.timing(pos, { toValue: { x: (yes ? 1 : -1) * width * 1.5, y: g.dy }, duration: 220, useNativeDriver: false }).start(() =>
            onDecide(yes),
          );
        } else {
          Animated.spring(pos, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: false }).start();
        }
      },
    }),
  ).current;

  const rotate = pos.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-14deg', '0deg', '14deg'] });
  const yesOpacity = pos.x.interpolate({ inputRange: [0, SWIPE_OUT], outputRange: [0, 1], extrapolate: 'clamp' });
  const noOpacity = pos.x.interpolate({ inputRange: [-SWIPE_OUT, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  const m = match;
  return (
    <Animated.View
      {...(isTop ? responder.panHandlers : {})}
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        isTop
          ? { transform: [{ translateX: pos.x }, { translateY: pos.y }, { rotate }] }
          : { transform: [{ scale: 1 - depth * 0.05 }, { translateY: depth * 14 }], opacity: 1 - depth * 0.25 },
      ]}
    >
      {isTop && (
        <>
          <Animated.View style={[styles.stamp, styles.stampYes, { borderColor: colors.accent, opacity: yesOpacity }]}>
            <T weight="bold" size={22} color={colors.accent} style={{ fontFamily: fonts.display }}>
              APPLY
            </T>
          </Animated.View>
          <Animated.View style={[styles.stamp, styles.stampNo, { borderColor: colors.destructive, opacity: noOpacity }]}>
            <T weight="bold" size={22} color={colors.destructive} style={{ fontFamily: fonts.display }}>
              NOPE
            </T>
          </Animated.View>
        </>
      )}
      <Pressable onPress={() => router.push(`/match/${m.id}`)} disabled={!isTop} style={{ flex: 1 }} testID={`match-card-${m.id}`}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <CompanyAvatar name={m.job.company} size={56} />
          <ScoreBadge score={m.score} size={60} />
        </View>
        <T weight="bold" size={22} style={{ marginTop: 16, lineHeight: 28 }} numberOfLines={3}>
          {m.job.title}
        </T>
        <T size={15} color={colors.mutedForeground} style={{ marginTop: 2 }} numberOfLines={1}>
          {m.job.company} · {m.job.location}
        </T>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
          {m.job.workMode && <Chip label={m.job.workMode} tone="violet" />}
          <Chip label={`${m.mustHavesMet}/${m.mustHavesTotal} must-haves`} tone={m.mustHavesMet === m.mustHavesTotal ? 'lime' : 'warn'} />
        </View>
        <T size={14} style={{ marginTop: 14 }} numberOfLines={3}>
          {m.verdict}
        </T>
        <LowFitNote show={lowFit} pending={pending} onApply={onTailorApply} />
        <View style={{ marginTop: 12, gap: 6 }}>
          {m.strengths.slice(0, 3).map((s, i) => (
            <View key={`s${i}`} style={{ flexDirection: 'row', gap: 8 }}>
              <Feather name="check" size={15} color={colors.accent} style={{ marginTop: 3 }} />
              <T size={13} style={{ flex: 1 }} numberOfLines={2}>
                {s}
              </T>
            </View>
          ))}
          {m.gaps.slice(0, 1).map((g, i) => (
            <View key={`g${i}`} style={{ flexDirection: 'row', gap: 8 }}>
              <Feather name="alert-triangle" size={14} color={colors.warning} style={{ marginTop: 3 }} />
              <T size={13} color={colors.mutedForeground} style={{ flex: 1 }} numberOfLines={2}>
                {g}
              </T>
            </View>
          ))}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', borderRadius: 999, borderWidth: 1, padding: 4, marginTop: 14, marginBottom: 12 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 999 },
  deck: { flex: 1, marginHorizontal: 20, marginTop: 8 },
  card: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 28, borderWidth: 1, padding: 20 },
  stamp: { position: 'absolute', top: 24, zIndex: 10, borderWidth: 3, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 2 },
  stampYes: { left: 20, transform: [{ rotate: '-12deg' }] },
  stampNo: { right: 20, transform: [{ rotate: '12deg' }] },
  actions: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 24, paddingTop: 34, paddingBottom: 6 },
  round: { width: 68, height: 68, borderRadius: 34, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  roundSmall: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
