import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useListMailboxes, useDisconnectMailbox, useStartMailboxConnect, type MailboxConnection } from '@workspace/api-client-react';
import { Banner, Button, Card, T } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { errorMessage } from '@/lib/api';

WebBrowser.maybeCompleteAuthSession();

function label(row: MailboxConnection) {
  if (!row.configured) return 'Not configured';
  if (row.status === 'connected' && row.liveDraftVerified) return 'Draft saved';
  if (row.status === 'connected') return 'Authorized, no draft yet';
  if (row.status === 'needs_reauth') return 'Reconnect required';
  return 'Not connected';
}

export default function MailboxScreen() {
  const colors = useColors();
  const mailboxes = useListMailboxes();
  const start = useStartMailboxConnect();
  const disconnect = useDisconnectMailbox();
  const [notice, setNotice] = useState<string | null>(null);

  const connect = (provider: 'gmail' | 'outlook') => {
    setNotice(null);
    start.mutate(
      { provider, data: { client: 'mobile' } },
      {
        onSuccess: async (row) => {
          const result = await WebBrowser.openAuthSessionAsync(row.authorizeUrl, 'jobcaptain-mobile://mailbox');
          if (result.type === 'success') {
            setNotice('Returned from the provider. Refresh to see whether the mailbox is authorized. A draft is not saved until you approve one.');
            void mailboxes.refetch();
          }
        },
        onError: (e) => setNotice(errorMessage(e)),
      },
    );
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, gap: 12 }}>
      <T size={14} color={colors.mutedForeground}>
        Connect Gmail or Outlook to save an approved cover letter and CV into Drafts. Saving a draft does not send it, and this connection does not read your inbox. Unattended email is a separate opt-in and is off unless the server enables it.
      </T>
      {notice && <Banner text={notice} />}
      {(mailboxes.data ?? []).map((row) => (
        <Card key={row.provider} style={{ gap: 8 }}>
          <T weight="semibold" size={17}>{row.provider === 'gmail' ? 'Gmail' : 'Outlook'}</T>
          <T size={13} color={colors.mutedForeground}>{label(row)}. {row.note}</T>
          {row.accountEmail ? <T size={13}>{row.accountEmail}</T> : null}
          {!row.configured && row.missingConfig.length > 0 ? (
            <T size={12} color={colors.mutedForeground}>Server missing: {row.missingConfig.join(', ')}</T>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <Button label={row.status === 'connected' ? 'Reconnect' : 'Connect'} small disabled={!row.configured || start.isPending} onPress={() => connect(row.provider)} />
            {row.status !== 'disconnected' && (
              <Button label="Disconnect" variant="outline" small onPress={() => disconnect.mutate({ provider: row.provider }, { onSuccess: () => void mailboxes.refetch() })} />
            )}
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
