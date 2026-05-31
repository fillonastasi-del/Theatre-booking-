import React, { useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradientForTitle } from '../theme';

// Show poster with a graceful, good-looking fallback if the image
// is missing or fails to load (keeps the UI polished offline too).
// `shade` controls the legibility gradient: 'bottom' (cards) or 'full' (hero).
export default function Poster({ uri, title = '', style, rounded = 0, shade = 'bottom' }) {
  const [failed, setFailed] = useState(false);
  const showImage = uri && !failed;
  const [c1, c2] = gradientForTitle(title);

  return (
    <View style={[styles.wrap, { borderRadius: rounded }, style]}>
      {showImage ? (
        <Image
          source={{ uri }}
          style={[StyleSheet.absoluteFill, { borderRadius: rounded }]}
          resizeMode="cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <LinearGradient
          colors={[c1, c2]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.fallback, { borderRadius: rounded }]}
        >
          <View style={styles.fallbackAccent} />
          <Text style={styles.fallbackText}>{(title[0] || '🎭').toUpperCase()}</Text>
        </LinearGradient>
      )}
      {/* smooth bottom-up gradient so overlaid text is always legible */}
      <LinearGradient
        colors={shade === 'full'
          ? ['rgba(11,10,18,0.1)', 'rgba(11,10,18,0.25)', 'rgba(11,10,18,0.96)']
          : ['transparent', 'rgba(11,10,18,0.88)']}
        style={[StyleSheet.absoluteFill, { borderRadius: rounded }]}
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap:     { overflow: 'hidden', backgroundColor: colors.card },
  fallback: { alignItems: 'center', justifyContent: 'center' },
  fallbackAccent: { position: 'absolute', top: -40, right: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.18)' },
  fallbackText: { fontSize: 56, fontWeight: '900', color: 'rgba(255,255,255,0.9)' },
});
