import React, { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { getGetProfileQueryKey, useUpdateProfile, useUploadCv } from '@workspace/api-client-react';
import { Banner, Button, Card, T } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { errorMessage } from '@/lib/api';
import { pickCv } from '@/lib/cvUpload';
import { fonts } from '@/constants/colors';

export default function OnboardingScreen() {
  const colors = useColors();
  const qc = useQueryClient();
  const update = useUpdateProfile();
  const upload = useUploadCv();
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const finish = () => {
    if (!name.trim() || !title.trim()) {
      setNotice('Add your name and one target role.');
      return;
    }
    update.mutate(
      {
        data: {
          fullName: name.trim(),
          targetTitles: [title.trim()],
          targetLocations: ['Dubai'],
          onboardingComplete: true,
          scheduleSlots: ['09:00', '18:00'],
        },
      },
      {
        onSuccess: () => {
          void qc.invalidateQueries({ queryKey: getGetProfileQueryKey() });
          router.replace('/');
        },
        onError: (e) => setNotice(errorMessage(e)),
      },
    );
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 24, gap: 14 }}>
      <T weight="semibold" size={28} style={{ fontFamily: fonts.display }}>Set up Aqion JobHunter AI</T>
      <T size={14} color={colors.mutedForeground}>
        One portal is AED 50 a month. All four portals are AED 100 a month. Payments are not collected in this build. Nothing is submitted without you.
      </T>
      {notice && <Banner text={notice} />}
      <Card style={{ gap: 10 }}>
        <T weight="semibold">Your name</T>
        <TextInput value={name} onChangeText={setName} placeholder="Name on your CV" placeholderTextColor={colors.mutedForeground} style={{ color: colors.foreground, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12 }} />
        <T weight="semibold">Target role</T>
        <TextInput value={title} onChangeText={setTitle} placeholder="Product manager" placeholderTextColor={colors.mutedForeground} style={{ color: colors.foreground, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12 }} />
      </Card>
      <Button
        label={upload.isPending ? 'Reading CV' : 'Upload a CV'}
        variant="outline"
        onPress={async () => {
          try {
            const data = await pickCv();
            if (!data) return;
            upload.mutate({ data }, { onSuccess: () => setNotice('CV stored as text. The original file is not kept.'), onError: (e) => setNotice(errorMessage(e)) });
          } catch (e) {
            setNotice(e instanceof Error ? e.message : 'Could not read that file.');
          }
        }}
      />
      <View>
        <Button label="Finish setup" onPress={finish} loading={update.isPending} />
      </View>
    </ScrollView>
  );
}
