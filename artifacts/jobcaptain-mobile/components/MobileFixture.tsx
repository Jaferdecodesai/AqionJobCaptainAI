import React from 'react';
import { ScrollView, View } from 'react-native';
import { Button, Card, T } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { GraffitiWordmark } from '@/components/Brand';

/** Shown only when the Clerk publishable key is absent. It is not a customer session. */
export function MobileFixture() {
  const colors = useColors();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 24, gap: 12 }}>
      <T size={12} color={colors.accent} weight="semibold">TEST FIXTURE</T>
      <GraffitiWordmark width={180} />
      <T size={14} color={colors.mutedForeground}>
        Clerk is not configured. Customer sign-in is closed. This screen does not connect a mailbox. Unattended email stays off here, and this screen does not send mail.
      </T>
      {['Gmail', 'Outlook'].map((name) => (
        <Card key={name} style={{ gap: 8 }}>
          <T weight="semibold" size={18}>{name}</T>
          <T size={13} color={colors.mutedForeground}>Not configured. Connect stays off until the server has OAuth credentials.</T>
          <View>
            <Button label="Connect unavailable" disabled onPress={() => undefined} />
          </View>
        </Card>
      ))}
      <Card style={{ gap: 6 }}>
        <T weight="semibold">Local draft</T>
        <T size={13} color={colors.mutedForeground}>Only in JobCaptain. Not in a mailbox. Not sent.</T>
      </Card>
    </ScrollView>
  );
}
