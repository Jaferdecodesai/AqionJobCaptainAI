import React from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';

/** Original brand artwork; keep these in sync with the masters in brand/. */
export function CaptainEmblem({ size = 64, style }: { size?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={require('@/assets/images/emblem.png')}
      resizeMode="contain"
      accessibilityLabel="Aqion JobHunter AI captain's-hat emblem"
      style={[{ width: size, height: size, flexShrink: 0 }, style]}
    />
  );
}

export function GraffitiWordmark({ width = 200, style }: { width?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={require('@/assets/images/wordmark.png')}
      resizeMode="contain"
      accessibilityLabel="Aqion JobHunter AI"
      style={[{ width, height: width * (572 / 1000), maxWidth: '100%', flexShrink: 1 }, style]}
    />
  );
}
