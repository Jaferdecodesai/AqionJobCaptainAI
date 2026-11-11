import React from 'react';
import { Pressable, View } from 'react-native';
import { LOW_FIT_ACTION, LOW_FIT_NOTE } from '@/lib/fit';
import { useColors } from '@/hooks/useColors';
import { T } from '@/components/ui';

export function LowFitNote({
  show,
  pending = false,
  onApply,
}: {
  show: boolean;
  pending?: boolean;
  onApply: () => void;
}) {
  const colors = useColors();
  if (!show) return null;
  return (
    <View testID="note-low-fit" style={{ marginTop: 12, gap: 8 }}>
      <T size={13} color={colors.mutedForeground}>
        {LOW_FIT_NOTE}
      </T>
      <Pressable testID="button-tailor-apply" onPress={onApply} disabled={pending} style={{ alignSelf: 'flex-start' }}>
        <T size={14} weight="semibold">
          {pending ? 'Tailoring' : LOW_FIT_ACTION}
        </T>
      </Pressable>
    </View>
  );
}
