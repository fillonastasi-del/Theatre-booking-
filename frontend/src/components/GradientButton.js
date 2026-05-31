import React from 'react';
import { Text, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, gradients, shadow } from '../theme';

// Primary call-to-action: a violet→pink gradient with a soft glow.
// Falls back to a flat muted state when disabled.
export default function GradientButton({
  title, onPress, loading = false, disabled = false,
  icon, style, textStyle, colors: gradColors = gradients.brand,
}) {
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        styles.wrap,
        !off && shadow.glow,
        pressed && !off && { transform: [{ scale: 0.98 }], opacity: 0.95 },
        style,
      ]}
    >
      <LinearGradient
        colors={off ? [colors.cardBorder, colors.cardBorder] : gradColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.grad}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            {icon && <Ionicons name={icon} size={18} color="#fff" style={{ marginRight: 8 }} />}
            <Text style={[styles.text, off && { color: colors.textFaint }, textStyle]}>{title}</Text>
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.md, overflow: 'hidden' },
  grad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, paddingHorizontal: 22 },
  text: { color: '#fff', fontWeight: '800', fontSize: 16, letterSpacing: 0.3 },
});
