import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, Share, StyleSheet, Switch, TextInput, View, type TextInputProps } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetPortfolioQueryKey,
  getGetPublicPortfolioQueryKey,
  useDeletePortfolio,
  useGeneratePortfolio,
  useGetPortfolio,
  useGetProfile,
  useListCvs,
  usePublishPortfolio,
  useSavePortfolio,
  useUnpublishPortfolio,
  type Portfolio,
  type PortfolioContent,
  type PortfolioResult,
} from '@workspace/api-client-react';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { Banner, Button, Card, Chip, Display, SectionLabel, T, tap, useTabBarSpace, useTopInset } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { errorMessage } from '@/lib/api';
import { confirmAction } from '@/lib/confirm';
import { SLUG_RE, cleanPortfolio, emptyPortfolio, normalizePortfolio, publicPortfolioUrl, slugify, validatePortfolio } from '@/lib/portfolio';
import { fonts } from '@/constants/colors';

const same = (a: PortfolioContent, b: PortfolioContent) => JSON.stringify(cleanPortfolio(a)) === JSON.stringify(cleanPortfolio(b));
const statusOf = (e: unknown) => (e && typeof e === 'object' && typeof (e as { status?: unknown }).status === 'number' ? (e as { status: number }).status : undefined);

function Input({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  const colors = useColors();
  return (
    <View style={{ gap: 5 }}>
      <T size={12} weight="medium" color={colors.secondaryForeground}>{label}</T>
      <TextInput
        placeholderTextColor={colors.mutedForeground}
        {...props}
        style={[
          styles.input,
          { backgroundColor: colors.card, borderColor: error ? colors.destructive : colors.input, color: colors.foreground, fontFamily: fonts.regular },
          props.multiline ? { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 } : null,
        ]}
      />
      {!!error && <T size={12} color={colors.destructive}>{error}</T>}
    </View>
  );
}

function ListEditor({ items, onChange, placeholder, max, testID, multiline }: { items: string[]; onChange: (v: string[]) => void; placeholder: string; max: number; testID: string; multiline?: boolean }) {
  const colors = useColors();
  return (
    <View style={{ gap: 8 }}>
      {items.map((v, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          <TextInput
            testID={`${testID}-${i}`}
            value={v}
            multiline={multiline}
            onChangeText={(t) => onChange(items.map((x, j) => (j === i ? t : x)))}
            placeholder={placeholder}
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, { flex: 1, backgroundColor: colors.card, borderColor: colors.input, color: colors.foreground, fontFamily: fonts.regular }, multiline ? { minHeight: 64, textAlignVertical: 'top', paddingTop: 12 } : null]}
          />
          <Pressable testID={`${testID}-remove-${i}`} hitSlop={8} onPress={() => onChange(items.filter((_, j) => j !== i))} style={styles.remove}>
            <Feather name="x" size={18} color={colors.destructive} />
          </Pressable>
        </View>
      ))}
      {items.length < max && (
        <Pressable testID={`${testID}-add`} onPress={() => { tap(); onChange([...items, '']); }} style={[styles.add, { borderColor: colors.input }]}>
          <Feather name="plus" size={14} color={colors.primary} />
          <T size={13} weight="medium" color={colors.primary}>Add</T>
        </Pressable>
      )}
    </View>
  );
}

const splitTags = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

export default function PortfolioScreen() {
  const colors = useColors();
  const top = useTopInset();
  const bottom = useTabBarSpace();
  const qc = useQueryClient();
  const q = useGetPortfolio();
  const profile = useGetProfile();
  const cvs = useListCvs();
  const save = useSavePortfolio();
  const gen = useGeneratePortfolio();
  const publish = usePublishPortfolio();
  const unpublish = useUnpublishPortfolio();
  const del = useDeletePortfolio();
  const [c, setC] = useState<PortfolioContent>(emptyPortfolio());
  const [skillsText, setSkillsText] = useState<string>('');
  const [slug, setSlug] = useState<string>('');
  const [consent, setConsent] = useState<boolean>(false);
  const [showErrors, setShowErrors] = useState<boolean>(false);
  const [notice, setNotice] = useState<{ text: string; tone: 'lime' | 'danger' | 'warn' } | null>(null);
  const lastSaved = useRef<PortfolioContent>(emptyPortfolio());
  const initialized = useRef<boolean>(false);
  const portfolio = q.data?.portfolio ?? null;

  const load = (content: PortfolioContent) => {
    setC(content);
    setSkillsText(content.skills.join(', '));
  };

  useEffect(() => {
    if (initialized.current || !q.data) return;
    initialized.current = true;
    if (q.data.portfolio) {
      const n = normalizePortfolio(q.data.portfolio.content);
      lastSaved.current = n;
      load(n);
      setSlug(q.data.portfolio.slug ?? slugify(n.fullName));
    }
  }, [q.data]);

  const current: PortfolioContent = useMemo(() => ({ ...c, skills: splitTags(skillsText).slice(0, 40) }), [c, skillsText]);
  const latest = useRef(current);
  latest.current = current;
  const dirty = !same(current, lastSaved.current);
  const errors = useMemo(() => validatePortfolio(current), [current]);
  const valid = Object.keys(errors).length === 0;
  const err = (k: string) => (showErrors ? errors[k] : undefined);
  const set = <K extends keyof PortfolioContent>(k: K, v: PortfolioContent[K]) => setC((x) => ({ ...x, [k]: v }));

  const apply = (p: Portfolio, submitted: PortfolioContent) => {
    const n = normalizePortfolio(p.content);
    lastSaved.current = n;
    if (same(cleanPortfolio(latest.current), submitted)) load(n);
    qc.setQueryData<PortfolioResult>(getGetPortfolioQueryKey(), { portfolio: p });
    if (!slug && n.fullName) setSlug(slugify(n.fullName));
  };

  const guard = () => {
    if (valid) return true;
    setShowErrors(true);
    setNotice({ text: Object.values(errors)[0] ?? 'Check the highlighted fields.', tone: 'danger' });
    return false;
  };

  const doSave = async () => {
    setNotice(null);
    if (!guard()) return;
    const submitted = cleanPortfolio(current);
    try {
      apply(await save.mutateAsync({ data: submitted }), submitted);
      tap('success');
      setNotice({ text: portfolio?.published ? 'Draft saved. Your public page is unchanged until you update it.' : 'Private draft saved.', tone: 'lime' });
    } catch (e) {
      setNotice({ text: errorMessage(e, 'Draft not saved.'), tone: 'danger' });
    }
  };

  const doGenerate = async () => {
    setNotice(null);
    if (!guard()) return;
    const submitted = cleanPortfolio(current);
    try {
      apply(await gen.mutateAsync({ data: submitted }), submitted);
      tap('success');
      setNotice({ text: 'Summary polished from your facts and saved as a private draft. Read it before publishing.', tone: 'lime' });
    } catch (e) {
      setNotice({ text: errorMessage(e, 'Could not generate.'), tone: 'danger' });
    }
  };

  const doPublish = async () => {
    setNotice(null);
    if (!SLUG_RE.test(slug)) {
      setNotice({ text: 'Link must be 3 to 60 lowercase letters, numbers or hyphens.', tone: 'danger' });
      return;
    }
    try {
      const p = await publish.mutateAsync({ data: { slug, consent: true } });
      qc.setQueryData<PortfolioResult>(getGetPortfolioQueryKey(), { portfolio: p });
      void qc.invalidateQueries({ queryKey: getGetPortfolioQueryKey() });
      if (p.slug) void qc.invalidateQueries({ queryKey: getGetPublicPortfolioQueryKey(p.slug) });
      setConsent(false);
      tap('success');
      setNotice({ text: portfolio?.published ? 'Public page updated.' : 'Published. Share your link below.', tone: 'lime' });
    } catch (e) {
      setNotice({ text: statusOf(e) === 409 ? 'That link is taken. Try another.' : errorMessage(e, 'Could not publish.'), tone: 'danger' });
    }
  };

  const prefill = () => {
    const p = profile.data;
    const cv = cvs.data?.find((x) => x.isDefault) ?? cvs.data?.[0];
    setC((x) => ({ ...x, fullName: x.fullName || p?.fullName || '', headline: x.headline || p?.headline || cv?.titles[0] || '', location: x.location || p?.city || '' }));
    if (!skillsText.trim() && cv?.skills.length) setSkillsText(cv.skills.slice(0, 40).join(', '));
    tap();
  };

  const url = portfolio?.slug ? publicPortfolioUrl(portfolio.slug) : null;

  if (q.isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: top + 20, paddingHorizontal: 20, gap: 12 }}>
        {[120, 200, 160].map((h, i) => <View key={i} style={{ height: h, borderRadius: 16, backgroundColor: colors.secondary }} />)}
      </View>
    );
  }
  if (q.isError) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: top + 20, paddingHorizontal: 20, gap: 12 }}>
        <Banner text={errorMessage(q.error, 'Your portfolio could not load.')} />
        <Button testID="button-retry-portfolio" label="Retry" icon="rotate-cw" variant="outline" onPress={() => q.refetch()} />
      </View>
    );
  }

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: top + 16, paddingBottom: bottom, paddingHorizontal: 20 }}
      bottomOffset={24}
    >
      <T size={12} weight="medium" color={colors.mutedForeground} style={{ letterSpacing: 0.6, textTransform: 'uppercase' }}>Portfolio Vitae</T>
      <Display size={30} style={{ marginTop: 6 }}>Only true things, well told</Display>
      <T size={14} color={colors.mutedForeground} style={{ marginTop: 8 }}>
        Drafts stay private. A public link exists only after you publish with consent.
      </T>

      <Card style={{ marginTop: 18 }} testID="card-status">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dirty ? colors.warning : colors.accent }} />
          <T weight="semibold" style={{ flex: 1 }}>{dirty ? 'Unsaved changes' : portfolio ? 'Draft saved' : 'Nothing saved yet'}</T>
          <Chip label={portfolio?.published ? 'Public' : 'Private'} tone={portfolio?.published ? 'lime' : 'neutral'} icon={portfolio?.published ? 'globe' : 'lock'} />
        </View>
        {portfolio?.published && url && (
          <View style={{ marginTop: 12, gap: 8 }}>
            <T size={13} color={colors.primary} numberOfLines={1}>{url.replace(/^https?:\/\//, '')}</T>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button testID="button-share-link" small label="Share" icon="share" onPress={() => void Share.share({ message: url, url })} style={{ flex: 1 }} />
              <Button testID="button-open-link" small variant="outline" label="Open" icon="external-link" onPress={() => void Linking.openURL(url)} style={{ flex: 1 }} />
              <Button testID="button-copy-link" small variant="outline" icon="copy" onPress={() => { void Clipboard.setStringAsync(url); tap('success'); setNotice({ text: 'Link copied.', tone: 'lime' }); }} />
            </View>
          </View>
        )}
      </Card>

      {notice && <View style={{ marginTop: 12 }}><Banner text={notice.text} tone={notice.tone} /></View>}

      {!portfolio && (
        <Button testID="button-prefill" variant="outline" label="Fill from my profile" icon="user" onPress={prefill} style={{ marginTop: 14 }} disabled={profile.isLoading} />
      )}

      <SectionLabel>Identity</SectionLabel>
      <Card style={{ gap: 12 }}>
        <Input testID="input-full-name" label="Full name" value={c.fullName} maxLength={120} onChangeText={(t) => set('fullName', t)} error={err('fullName')} />
        <Input testID="input-headline" label="Headline" value={c.headline} maxLength={200} onChangeText={(t) => set('headline', t)} error={err('headline')} />
        <Input testID="input-location" label="Location" value={c.location} maxLength={160} onChangeText={(t) => set('location', t)} />
        <Input testID="input-avatar-url" label="Photo URL (optional, https)" value={c.avatarUrl} maxLength={500} autoCapitalize="none" keyboardType="url" onChangeText={(t) => set('avatarUrl', t)} error={err('avatarUrl')} />
      </Card>

      <SectionLabel>Contact links</SectionLabel>
      <Card style={{ gap: 12 }}>
        <Input testID="input-email" label="Email (optional, public if filled)" value={c.email} maxLength={254} autoCapitalize="none" keyboardType="email-address" onChangeText={(t) => set('email', t)} error={err('email')} />
        <Input testID="input-website" label="Website" value={c.website} maxLength={500} autoCapitalize="none" keyboardType="url" placeholder="https://" onChangeText={(t) => set('website', t)} error={err('website')} />
        <Input testID="input-linkedin" label="LinkedIn" value={c.linkedin} maxLength={500} autoCapitalize="none" keyboardType="url" placeholder="https://" onChangeText={(t) => set('linkedin', t)} error={err('linkedin')} />
        <Input testID="input-github" label="GitHub" value={c.github} maxLength={500} autoCapitalize="none" keyboardType="url" placeholder="https://" onChangeText={(t) => set('github', t)} error={err('github')} />
      </Card>

      <SectionLabel>Summary and skills</SectionLabel>
      <Card style={{ gap: 12 }}>
        <Input testID="input-summary" label="Summary" value={c.summary} maxLength={6000} multiline onChangeText={(t) => set('summary', t)} />
        <Button testID="button-generate-summary" variant="ghost" small label={gen.isPending ? 'Polishing summary' : 'Polish summary with AI'} icon="star" loading={gen.isPending} disabled={save.isPending} onPress={doGenerate} />
        <Input testID="input-skills" label="Skills, separated by commas" value={skillsText} onChangeText={setSkillsText} />
      </Card>

      <SectionLabel>Key achievements</SectionLabel>
      <ListEditor testID="input-achievement" items={c.achievements} onChange={(v) => set('achievements', v)} placeholder="A specific, checkable result" max={20} multiline />

      <SectionLabel action="Add" onAction={() => set('projects', [...c.projects, { name: '', role: '', description: '', technologies: [], outcome: '', url: '' }])}>Projects</SectionLabel>
      <View style={{ gap: 10 }}>
        {c.projects.length === 0 && <T size={13} color={colors.mutedForeground}>No projects yet.</T>}
        {c.projects.map((p, i) => {
          const up = (patch: Partial<typeof p>) => set('projects', c.projects.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <Card key={i} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <T size={11} color={colors.mutedForeground} style={{ flex: 1, fontFamily: fonts.mono }}>PROJECT {String(i + 1).padStart(2, '0')}</T>
                <Pressable testID={`button-remove-project-${i}`} hitSlop={8} onPress={() => set('projects', c.projects.filter((_, j) => j !== i))}><Feather name="trash-2" size={16} color={colors.destructive} /></Pressable>
              </View>
              <Input testID={`input-project-name-${i}`} label="Name" value={p.name} maxLength={160} onChangeText={(t) => up({ name: t })} />
              <Input testID={`input-project-role-${i}`} label="Your role" value={p.role} maxLength={160} onChangeText={(t) => up({ role: t })} />
              <Input testID={`input-project-description-${i}`} label="Description" value={p.description} maxLength={3000} multiline onChangeText={(t) => up({ description: t })} />
              <Input testID={`input-project-outcome-${i}`} label="Outcome" value={p.outcome} maxLength={1500} onChangeText={(t) => up({ outcome: t })} />
              <Input testID={`input-project-tech-${i}`} label="Technologies, separated by commas" value={p.technologies.join(', ')} onChangeText={(t) => up({ technologies: t.split(',').map((x) => x.trimStart()).slice(0, 20) })} />
              <Input testID={`input-project-url-${i}`} label="Live link (https)" value={p.url} maxLength={500} autoCapitalize="none" keyboardType="url" onChangeText={(t) => up({ url: t })} error={err(`project-${i}`)} />
            </Card>
          );
        })}
      </View>

      <SectionLabel action="Add" onAction={() => set('experience', [...c.experience, { title: '', company: '', period: '', highlights: [] }])}>Experience</SectionLabel>
      <View style={{ gap: 10 }}>
        {c.experience.length === 0 && <T size={13} color={colors.mutedForeground}>No roles yet.</T>}
        {c.experience.map((e, i) => {
          const up = (patch: Partial<typeof e>) => set('experience', c.experience.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <Card key={i} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <T size={11} color={colors.mutedForeground} style={{ flex: 1, fontFamily: fonts.mono }}>ROLE {String(i + 1).padStart(2, '0')}</T>
                <Pressable testID={`button-remove-experience-${i}`} hitSlop={8} onPress={() => set('experience', c.experience.filter((_, j) => j !== i))}><Feather name="trash-2" size={16} color={colors.destructive} /></Pressable>
              </View>
              <Input testID={`input-exp-title-${i}`} label="Title" value={e.title} maxLength={160} onChangeText={(t) => up({ title: t })} />
              <Input testID={`input-exp-company-${i}`} label="Company" value={e.company} maxLength={160} onChangeText={(t) => up({ company: t })} />
              <Input testID={`input-exp-period-${i}`} label="Period" value={e.period} maxLength={100} onChangeText={(t) => up({ period: t })} />
              <T size={12} weight="medium" color={colors.secondaryForeground}>Highlights</T>
              <ListEditor testID={`input-exp-highlight-${i}`} items={e.highlights} onChange={(v) => up({ highlights: v })} placeholder="What you did and the result" max={12} />
            </Card>
          );
        })}
      </View>

      <SectionLabel action="Add" onAction={() => set('education', [...c.education, { qualification: '', institution: '', period: '' }])}>Education</SectionLabel>
      <View style={{ gap: 10 }}>
        {c.education.length === 0 && <T size={13} color={colors.mutedForeground}>No education entries yet.</T>}
        {c.education.map((e, i) => {
          const up = (patch: Partial<typeof e>) => set('education', c.education.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <Card key={i} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                <Pressable testID={`button-remove-education-${i}`} hitSlop={8} onPress={() => set('education', c.education.filter((_, j) => j !== i))}><Feather name="trash-2" size={16} color={colors.destructive} /></Pressable>
              </View>
              <Input testID={`input-edu-qualification-${i}`} label="Qualification" value={e.qualification} maxLength={200} onChangeText={(t) => up({ qualification: t })} />
              <Input testID={`input-edu-institution-${i}`} label="Institution" value={e.institution} maxLength={200} onChangeText={(t) => up({ institution: t })} />
              <Input testID={`input-edu-period-${i}`} label="Period" value={e.period} maxLength={100} onChangeText={(t) => up({ period: t })} />
            </Card>
          );
        })}
      </View>

      <SectionLabel>Certifications</SectionLabel>
      <ListEditor testID="input-certification" items={c.certifications} onChange={(v) => set('certifications', v)} placeholder="Certification, issuer, year" max={30} />

      <Button testID="button-save-draft" label="Save private draft" icon="save" onPress={doSave} loading={save.isPending} disabled={gen.isPending || (!dirty && !!portfolio)} style={{ marginTop: 24 }} />

      <SectionLabel>Publish</SectionLabel>
      <Card style={{ gap: 12 }} testID="card-publish">
        <Input testID="input-slug" label="Public link: /p/your-name" value={slug} maxLength={60} autoCapitalize="none" autoCorrect={false} onChangeText={(t) => setSlug(t.toLowerCase().replace(/[^a-z0-9-]/g, ''))} />
        {!!current.email.trim() && <Banner tone="warn" text={`Your email ${current.email.trim()} will be visible to anyone with the link.`} />}
        {dirty && <T size={12} color={colors.warning}>Save your draft first. Publishing copies the saved draft.</T>}
        <Pressable testID="switch-consent" onPress={() => setConsent((v) => !v)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Switch value={consent} onValueChange={setConsent} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.card} />
          <T size={13} style={{ flex: 1 }}>This content is accurate and I consent to it being public at this link.</T>
        </Pressable>
        <Button
          testID="button-publish"
          variant="accent"
          label={portfolio?.published ? 'Update public page' : 'Publish'}
          icon="globe"
          loading={publish.isPending}
          disabled={!portfolio || dirty || !valid || !consent || !SLUG_RE.test(slug)}
          onPress={doPublish}
        />
      </Card>

      {portfolio && (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          {portfolio.published && (
            <Button
              testID="button-unpublish"
              variant="outline"
              small
              label="Unpublish"
              icon="lock"
              loading={unpublish.isPending}
              style={{ flex: 1 }}
              onPress={() =>
                confirmAction('Take the public page down?', 'The link will show as unavailable. Your draft stays.', 'Unpublish', () =>
                  unpublish.mutate(undefined, {
                    onSuccess: (p) => {
                      qc.setQueryData<PortfolioResult>(getGetPortfolioQueryKey(), { portfolio: p });
                      if (portfolio.slug) void qc.invalidateQueries({ queryKey: getGetPublicPortfolioQueryKey(portfolio.slug) });
                      setNotice({ text: 'Public page taken down.', tone: 'lime' });
                    },
                    onError: (e) => setNotice({ text: errorMessage(e), tone: 'danger' }),
                  }),
                )
              }
            />
          )}
          <Button
            testID="button-delete-portfolio"
            variant="danger"
            small
            label="Delete"
            icon="trash-2"
            loading={del.isPending}
            style={{ flex: 1 }}
            onPress={() =>
              confirmAction('Delete your portfolio?', 'This removes the draft and any public page. This cannot be undone.', 'Delete', () =>
                del.mutate(undefined, {
                  onSuccess: () => {
                    if (portfolio.slug) void qc.invalidateQueries({ queryKey: getGetPublicPortfolioQueryKey(portfolio.slug) });
                    qc.setQueryData<PortfolioResult>(getGetPortfolioQueryKey(), { portfolio: null });
                    lastSaved.current = emptyPortfolio();
                    load(emptyPortfolio());
                    setSlug('');
                    setNotice({ text: 'Portfolio deleted.', tone: 'lime' });
                  },
                  onError: (e) => setNotice({ text: errorMessage(e), tone: 'danger' }),
                }),
              )
            }
          />
        </View>
      )}
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 46, fontSize: 15 },
  remove: { width: 40, height: 46, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderWidth: 1, borderStyle: 'dashed', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
});
