import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAuth, useSignUp } from '@clerk/expo';
import { type Href, Link, useRouter } from 'expo-router';
import { AuthShell, Divider, Field } from '@/components/AuthShell';
import { GoogleButton } from '@/components/GoogleButton';
import { Banner, Button, T } from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';

export default function SignUpScreen() {
  const colors = useColors();
  const { signUp, errors, fetchStatus } = useSignUp();
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const [emailAddress, setEmailAddress] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [problem, setProblem] = useState<string | null>(null);
  const busy = fetchStatus === 'fetching';

  const handleSubmit = async () => {
    setProblem(null);
    const { error } = await signUp.password({ emailAddress: emailAddress.trim(), password });
    if (!error) await signUp.verifications.sendEmailCode();
  };

  const handleVerify = async () => {
    await signUp.verifications.verifyEmailCode({ code });
    if (signUp.status === 'complete') {
      await signUp.finalize({
        navigate: ({ session, decorateUrl }) => {
          if (session?.currentTask) return;
          const url = decorateUrl('/');
          if (url.startsWith('http')) window.location.href = url;
          else router.replace(url as Href);
        },
      });
    } else {
      setProblem('That code did not work. Check it and try again.');
    }
  };

  if (signUp.status === 'complete' || isSignedIn) return null;

  if (
    signUp.status === 'missing_requirements' &&
    signUp.unverifiedFields.includes('email_address') &&
    signUp.missingFields.length === 0
  ) {
    return (
      <AuthShell tagline="One quick check">
        <T color={colors.mutedForeground} style={{ textAlign: 'center' }}>
          Enter the 6-digit code we sent to {emailAddress}.
        </T>
        <Field testID="code-input" label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" error={errors.fields.code?.message} />
        {problem && <Banner text={problem} />}
        <Button testID="verify-code" label="Verify and start" onPress={handleVerify} loading={busy} disabled={!code} />
        <Button label="Send a new code" variant="outline" onPress={() => signUp.verifications.sendEmailCode()} />
      </AuthShell>
    );
  }

  return (
    <AuthShell tagline={'Review every draft\nbefore it is yours to send.'}>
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
        error={errors.fields.emailAddress?.message}
      />
      <Field
        testID="password-input"
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        placeholder="At least 8 characters"
        error={errors.fields.password?.message}
      />
      {problem && <Banner text={problem} />}
      <Button testID="sign-up-submit" label="Create account" onPress={handleSubmit} loading={busy} disabled={!emailAddress || !password} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 8 }}>
        <Text style={{ fontFamily: fonts.regular, color: colors.mutedForeground, fontSize: 15 }}>Have an account? </Text>
        <Link href="/sign-in" asChild>
          <Pressable hitSlop={8}>
            <Text style={{ fontFamily: fonts.semibold, color: colors.accent, fontSize: 15 }}>Sign in</Text>
          </Pressable>
        </Link>
      </View>
      <View nativeID="clerk-captcha" />
    </AuthShell>
  );
}
