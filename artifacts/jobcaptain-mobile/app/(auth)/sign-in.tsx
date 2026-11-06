import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSignIn } from '@clerk/expo';
import { type Href, Link, useRouter } from 'expo-router';
import { AuthShell, Divider, Field } from '@/components/AuthShell';
import { GoogleButton } from '@/components/GoogleButton';
import { Banner, Button, T } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';

export default function SignInScreen() {
  const colors = useColors();
  const { signIn, errors, fetchStatus } = useSignIn();
  const router = useRouter();
  const [emailAddress, setEmailAddress] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [problem, setProblem] = useState<string | null>(null);
  const busy = fetchStatus === 'fetching';

  const finish = async () => {
    await signIn.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) return;
        const url = decorateUrl('/');
        if (url.startsWith('http')) window.location.href = url;
        else router.replace(url as Href);
      },
    });
  };

  const handleSubmit = async () => {
    setProblem(null);
    const { error } = await signIn.password({ emailAddress: emailAddress.trim(), password });
    if (error) return;
    if (signIn.status === 'complete') {
      await finish();
    } else if (signIn.status === 'needs_client_trust') {
      const emailCodeFactor = signIn.supportedSecondFactors.find((f) => f.strategy === 'email_code');
      if (emailCodeFactor) await signIn.mfa.sendEmailCode();
    } else if (signIn.status === 'needs_second_factor') {
      setProblem('This account uses two-step verification. Sign in on the web for now.');
    } else {
      setProblem('Sign-in did not finish. Check your details and try again.');
    }
  };

  const handleVerify = async () => {
    await signIn.mfa.verifyEmailCode({ code });
    if (signIn.status === 'complete') await finish();
  };

  if (signIn.status === 'needs_client_trust') {
    return (
      <AuthShell tagline="Check your inbox">
        <T color={colors.mutedForeground} style={{ textAlign: 'center' }}>
          We sent a code to {emailAddress}. It confirms this phone is yours.
        </T>
        <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" error={errors.fields.code?.message} />
        <Button testID="verify-code" label="Verify" onPress={handleVerify} loading={busy} disabled={!code} />
        <Button label="Send a new code" variant="outline" onPress={() => signIn.mfa.sendEmailCode()} />
        <Button label="Start over" variant="outline" onPress={() => signIn.reset()} />
      </AuthShell>
    );
  }

  return (
    <AuthShell tagline={'Your job hunt,\non autopilot.'}>
      <GoogleButton onError={setProblem} />
      <Divider label="or with email" />
      <Field
        testID="email-input"
        label="Email"
        value={emailAddress}
        onChangeText={setEmailAddress}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="you@email.com"
        error={errors.fields.identifier?.message}
      />
      <Field
        testID="password-input"
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
        placeholder="Your password"
        error={errors.fields.password?.message}
      />
      {problem && <Banner text={problem} />}
      <Button testID="sign-in-submit" label="Sign in" onPress={handleSubmit} loading={busy} disabled={!emailAddress || !password} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 8 }}>
        <Text style={{ fontFamily: fonts.regular, color: colors.mutedForeground, fontSize: 15 }}>New here? </Text>
        <Link href="/sign-up" asChild>
          <Pressable hitSlop={8}>
            <Text style={{ fontFamily: fonts.semibold, color: colors.accent, fontSize: 15 }}>Create an account</Text>
          </Pressable>
        </Link>
      </View>
    </AuthShell>
  );
}
