import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import GradientButton from '../components/GradientButton';
import { colors, radius, spacing, shadow, gradients } from '../theme';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password) return Alert.alert('Missing details', 'All fields are required');
    if (password.length < 6)          return Alert.alert('Weak password', 'Password must be at least 6 characters');
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
    } catch (err) {
      Alert.alert('Registration failed', err.response?.data?.error || 'Could not reach the server. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={gradients.screen} style={styles.flex}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logoCircle}>
            <Ionicons name="person-add" size={34} color="#fff" />
          </LinearGradient>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Join StagePass in seconds</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Full name</Text>
            <View style={styles.inputRow}>
              <Ionicons name="person-outline" size={18} color={colors.textFaint} style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Jane Doe" placeholderTextColor={colors.textFaint} value={name} onChangeText={setName} />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={18} color={colors.textFaint} style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="you@example.com" placeholderTextColor={colors.textFaint} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.textFaint} style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="At least 6 characters" placeholderTextColor={colors.textFaint} secureTextEntry={!showPw} value={password} onChangeText={setPassword} />
              <TouchableOpacity onPress={() => setShowPw(s => !s)} hitSlop={10}>
                <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          </View>

          <GradientButton title="Create account" icon="sparkles-outline" loading={loading} onPress={handleRegister} style={{ marginTop: spacing.sm }} />

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.linkWrap}>
            <Text style={styles.link}>Already have an account? <Text style={styles.linkBold}>Sign in</Text></Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex:       { flex: 1 },
  container:  { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  logoCircle: { alignSelf: 'center', width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md, ...shadow.glow },
  title:      { fontSize: 30, fontWeight: '900', textAlign: 'center', color: colors.text },
  subtitle:   { fontSize: 14, textAlign: 'center', color: colors.textMuted, marginTop: 6, marginBottom: spacing.xl },
  field:      { marginBottom: spacing.lg },
  label:      { color: colors.textMuted, fontSize: 12, fontWeight: '600', marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  inputRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.inputBg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cardBorder, paddingHorizontal: 14 },
  inputIcon:  { marginRight: 10 },
  input:      { flex: 1, paddingVertical: 15, fontSize: 15, color: colors.text },
  linkWrap:   { marginTop: spacing.xl, alignItems: 'center' },
  link:       { color: colors.textMuted, fontSize: 14 },
  linkBold:   { color: colors.primary, fontWeight: '700' },
});
