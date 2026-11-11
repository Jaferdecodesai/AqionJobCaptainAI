import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { BlurView } from 'expo-blur';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';

/** Two-line centered label so long destination names stay readable at six tabs. */
function TabLabel({ title, color }: { title: string; color: string }) {
  return (
    <Text numberOfLines={2} style={{ fontFamily: fonts.medium, fontSize: 10, lineHeight: 12, color, textAlign: 'center', marginTop: 1 }}>
      {title.replace(' ', '\n')}
    </Text>
  );
}

export default function TabLayout() {
  const colors = useColors();
  const isWeb = Platform.OS === 'web';
  const isIOS = Platform.OS === 'ios';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarLabel: ({ color, children }) => <TabLabel title={String(children)} color={color as string} />,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: isIOS ? 'transparent' : colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          elevation: 0,
          ...(isWeb ? { height: 92 } : {}),
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.card }]} />
          ),
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <Feather name="compass" size={21} color={color as string} /> }} />
      <Tabs.Screen name="matches" options={{ title: 'Matches', tabBarIcon: ({ color }) => <Feather name="layers" size={21} color={color as string} /> }} />
      <Tabs.Screen name="outbox" options={{ title: 'Drafts', tabBarIcon: ({ color }) => <Feather name="edit-3" size={21} color={color as string} /> }} />
      <Tabs.Screen name="interview-coach" options={{ title: 'Interview Coach', tabBarButtonTestID: 'tab-interview-coach', tabBarIcon: ({ color }) => <Feather name="mic" size={21} color={color as string} /> }} />
      <Tabs.Screen name="portfolio" options={{ title: 'Portfolio Vitae', tabBarButtonTestID: 'tab-portfolio-vitae', tabBarIcon: ({ color }) => <Feather name="briefcase" size={21} color={color as string} /> }} />
      <Tabs.Screen name="me" options={{ title: 'You', tabBarIcon: ({ color }) => <Feather name="user" size={21} color={color as string} /> }} />
    </Tabs>
  );
}
