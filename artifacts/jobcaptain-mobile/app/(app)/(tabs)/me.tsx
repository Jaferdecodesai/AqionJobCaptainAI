import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useUser } from '@clerk/expo';
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetDashboardSummaryQueryKey,
  getGetProfileQueryKey,
  getListCvsQueryKey,
  useDeleteAccount,
  useGetProfile,
  useListCvs,
  useUpdateProfile,
  useUploadCv,
} from '@workspace/api-client-react';
import { Banner, Button, Card, Chip, Display, SectionLabel, T, tap, useTabBarSpace, useTopInset } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { errorMessage } from '@/lib/api';
import { pickCv } from '@/lib/cvUpload';
import { useSecurity } from '@/lib/security';
import { fonts } from '@/constants/colors';

export default function MeScreen() {
  const colors = useColors();
  const top = useTopInset();
  const bottom = useTabBarSpace();
  const qc = useQueryClient();
  const { signOut } = useAuth();
  const { user } = useUser();
  const profile = useGetProfile();
  const cvs = useListCvs();
  const updateProfile = useUpdateProfile();
  const uploadCv = useUploadCv();
  const deleteAccount = useDeleteAccount();
  const { lockEnabled, biometricsAvailable, setLockEnabled, showcase, setShowcase } = useSecurity();
  const [newRole, setNewRole] = useState<string>('');
  const [notice, setNotice] = useState<{ text: string; tone: 'lime' | 'danger' } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string>('');
  const [showDelete, setShowDelete] = useState<boolean>(false);

  const p = profile.data;
  const roles = p?.targetTitles ?? [];

  const saveProfile = (data: Parameters<typeof updateProfile.mutate>[0]['data']) => {
    updateProfile.mutate(
      { data },
      {
        onSuccess: () => {
          void qc.invalidateQueries({ queryKey: getGetProfileQueryKey() });
          void qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        },
        onError: (e) => setNotice({ text: errorMessage(e), tone: 'danger' }),
      },
    );
  };

  const addRole = () => {
    const r = newRole.trim();
    if (!r || roles.includes(r)) return;
    saveProfile({ targetTitles: [...roles, r].slice(0, 10) });
    setNewRole('');
  };

  const addCv = async () => {
    setNotice(null);
    try {
      const data = await pickCv();
      if (!data) return;
      uploadCv.mutate(
        { data },
        {
          onSuccess: () => {
            tap('success');
            void qc.invalidateQueries({ queryKey: getListCvsQueryKey() });
            void qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
            setNotice({ text: 'CV added.', tone: 'lime' });
          },
          onError: (e) => setNotice({ text: errorMessage(e, 'Upload failed. Try a PDF or Word file.'), tone: 'danger' }),
        },
      );
    } catch (e) {
      setNotice({ text: e instanceof Error ? e.message : 'Could not read that file.', tone: 'danger' });
    }
  };

  const toggleLock = async (v: boolean) => {
    const ok = await setLockEnabled(v);
    if (!ok) setNotice({ text: 'Lock not changed. Biometric check was cancelled.', tone: 'danger' });
  };

  const doDelete = () => {
    deleteAccount.mutate(undefined, {
      onSuccess: async () => {
        qc.clear();
        await signOut();
      },
      onError: (e) => setNotice({ text: errorMessage(e, 'Could not delete the account. Try again.'), tone: 'danger' }),
    });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: top + 12, paddingBottom: bottom, paddingHorizontal: 20 }}
      keyboardShouldPersistTaps="handled"
    >
      <Display size={32}>You</Display>
      <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <T size={22} style={{ fontFamily: fonts.display }} color={colors.accent}>
            {(p?.fullName ?? user?.firstName ?? '?').charAt(0).toUpperCase()}
          </T>
        </View>
        <View style={{ flex: 1 }}>
          <T weight="semibold" size={17}>
            {p?.fullName ?? user?.fullName ?? 'Your name'}
          </T>
          <T size={13} color={colors.mutedForeground} numberOfLines={1}>
            {p?.email ?? user?.primaryEmailAddress?.emailAddress ?? ''}
          </T>
        </View>
        {p && <Chip label={p.plan === 'all' ? 'All portals' : 'One portal'} tone="violet" />}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <Button label="Mailbox" small style={{ flex: 1 }} onPress={() => router.push('/mailbox')} />
        <Button label="Tracking" variant="outline" small style={{ flex: 1 }} onPress={() => router.push('/tracking')} />
      </View>
      {p && (
        <Card style={{ marginTop: 12, gap: 8 }}>
          <T weight="semibold">Scan schedule</T>
          <T size={12} color={colors.mutedForeground}>Gulf time. Both off means scheduled scans stop. Run now still works. Phone push is not configured.</T>
          {(['09:00', '18:00'] as const).map((slot) => (
            <View key={slot} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <T>{slot}</T>
              <Switch
                value={p.scheduleSlots.includes(slot)}
                onValueChange={(on) => {
                  const next = on ? [...p.scheduleSlots, slot] : p.scheduleSlots.filter((item) => item !== slot);
                  saveProfile({ scheduleSlots: next.filter((item): item is '09:00' | '18:00' => item === '09:00' || item === '18:00') });
                }}
              />
            </View>
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T>Match alerts</T>
            <Switch value={p.notifyMatches} onValueChange={(notifyMatches) => saveProfile({ notifyMatches })} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T>Draft alerts</T>
            <Switch value={p.notifyDrafts} onValueChange={(notifyDrafts) => saveProfile({ notifyDrafts })} />
          </View>
        </Card>
      )}

      {notice && (
        <View style={{ marginTop: 14 }}>
          <Banner text={notice.text} tone={notice.tone} />
        </View>
      )}

      <SectionLabel>Agent</SectionLabel>
      <Card style={{ gap: 4 }}>
        <Row
          icon="power"
          title="Agent active"
          body={p?.agentPaused ? 'Paused. No scans or automatic sends.' : 'Scanning employers through the day.'}
          value={!(p?.agentPaused ?? false)}
          onChange={(v) => saveProfile({ agentPaused: !v })}
          testID="toggle-agent"
        />
      </Card>

      <SectionLabel>Roles I want</SectionLabel>
      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {roles.length === 0 && (
            <T size={14} color={colors.mutedForeground}>
              Add the job titles the Captain should hunt for.
            </T>
          )}
          {roles.map((r) => (
            <View key={r} style={[styles.roleChip, { backgroundColor: colors.secondary }]}>
              <T size={13} weight="medium">
                {r}
              </T>
              <Feather name="x" size={14} color={colors.mutedForeground} onPress={() => saveProfile({ targetTitles: roles.filter((x) => x !== r) })} />
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <TextInput
            testID="role-input"
            value={newRole}
            onChangeText={setNewRole}
            onSubmitEditing={addRole}
            placeholder="e.g. Product Designer"
            placeholderTextColor={colors.mutedForeground}
            returnKeyType="done"
            maxLength={60}
            style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.foreground }]}
          />
          <Button icon="plus" onPress={addRole} small disabled={!newRole.trim()} testID="add-role" />
        </View>
      </Card>

      <SectionLabel action="Add CV" onAction={addCv}>
        My CVs
      </SectionLabel>
      <Card style={{ gap: 12 }}>
        {(cvs.data ?? []).length === 0 ? (
          <Button label="Upload CV" icon="upload" onPress={addCv} loading={uploadCv.isPending} testID="me-upload-cv" />
        ) : (
          (cvs.data ?? []).map((cv) => (
            <View key={cv.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Feather name="file-text" size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <T weight="semibold" numberOfLines={1}>
                  {cv.label}
                </T>
                <T size={12} color={colors.mutedForeground} numberOfLines={1}>
                  {cv.titles.slice(0, 2).join(' · ') || cv.fileName}
                </T>
              </View>
              {cv.isDefault && <Chip label="Main" tone="lime" />}
            </View>
          ))
        )}
      </Card>

      <SectionLabel>Privacy and security</SectionLabel>
      <Card style={{ gap: 14 }}>
        {Platform.OS !== 'web' && (
          <Row
            icon="lock"
            title="App lock"
            body={biometricsAvailable ? 'Face ID, fingerprint or phone PIN to open Aqion JobHunter AI.' : 'Set up a fingerprint or face unlock on this phone first.'}
            value={lockEnabled}
            onChange={toggleLock}
            disabled={!biometricsAvailable && !lockEnabled}
            testID="toggle-lock"
          />
        )}
        <Row
          icon="eye-off"
          title="Showcase mode"
          body="Hide recruiter addresses so you can share screenshots."
          value={showcase}
          onChange={setShowcase}
          testID="toggle-showcase-me"
        />
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <Feather name="shield" size={18} color={colors.accent} style={{ marginTop: 2 }} />
          <T size={13} color={colors.mutedForeground} style={{ flex: 1 }}>
            Your sign-in is kept in the phone's secure storage, data travels encrypted, and the app hides itself in the app switcher.
          </T>
        </View>
      </Card>

      <View style={{ gap: 10, marginTop: 28 }}>
        <Button label="Sign out" icon="log-out" variant="outline" onPress={() => void signOut()} testID="sign-out" />
        {!showDelete ? (
          <Button label="Delete account" icon="trash-2" variant="ghost" onPress={() => setShowDelete(true)} testID="delete-account" />
        ) : (
          <Card style={{ borderColor: colors.destructive, gap: 10 }}>
            <T weight="semibold">Delete everything?</T>
            <T size={13} color={colors.mutedForeground}>
              This permanently removes your account, CVs, matches and outbox. Type DELETE to confirm.
            </T>
            <TextInput
              testID="delete-confirm"
              value={confirmDelete}
              onChangeText={setConfirmDelete}
              autoCapitalize="characters"
              placeholder="DELETE"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.foreground, flex: 0 }]}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Cancel" variant="outline" small onPress={() => setShowDelete(false)} style={{ flex: 1 }} />
              <Button
                label="Delete"
                variant="danger"
                small
                onPress={doDelete}
                disabled={confirmDelete !== 'DELETE'}
                loading={deleteAccount.isPending}
                style={{ flex: 1 }}
                testID="delete-confirm-button"
              />
            </View>
          </Card>
        )}
      </View>
    </ScrollView>
  );
}

function Row({
  icon,
  title,
  body,
  value,
  onChange,
  disabled,
  testID,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  title: string;
  body: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  testID?: string;
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Feather name={icon} size={20} color={colors.foreground} />
      <View style={{ flex: 1 }}>
        <T weight="semibold">{title}</T>
        <T size={13} color={colors.mutedForeground}>
          {body}
        </T>
      </View>
      <Switch
        testID={testID}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.secondary, true: colors.primary }}
        thumbColor={value ? colors.accent : colors.card}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  roleChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  input: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontFamily: fonts.regular, fontSize: 15 },
});
