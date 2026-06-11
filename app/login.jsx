// app/login.jsx
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, TextInput, Button, Snackbar, IconButton } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { signIn, resetPassword } from '../services/auth';

export default function LoginPage() {
  const theme  = useTheme();
  const router = useRouter();
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);
  const [snack, setSnack]     = useState('');
  const [showSnack, setShowSnack] = useState(false);

  async function handleSignIn() {
    if (!email.trim()) { setSnack('Please enter your email.'); setShowSnack(true); return; }
    if (!password) { setSnack('Please enter your password.'); setShowSnack(true); return; }
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      router.back();
    } catch (e) {
      setSnack(e.message || 'Sign in failed.');
      setShowSnack(true);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    if (!email) { setSnack('Enter your email first.'); setShowSnack(true); return; }
    try {
      await resetPassword(email.trim());
      setSnack('Password reset email sent!');
    } catch {
      setSnack('Failed to send reset email.');
    }
    setShowSnack(true);
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      {/* Close button */}
      <View style={styles.closeRow}>
        <View style={{ flex: 1 }} />
        <View style={[styles.closeBtn, { backgroundColor: theme.colors.surfaceVariant }]}>
          <IconButton icon="close" size={18} onPress={() => router.back()} iconColor={theme.colors.onSurface} />
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={[styles.heading, { color: theme.colors.onSurface }]}>Sign In</Text>
        <Text style={[styles.sub, { color: theme.colors.onSurfaceVariant }]}>Welcome back</Text>

        <TextInput
          mode="outlined"
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
          left={<TextInput.Icon icon="email-outline" />}
          outlineColor={theme.colors.outline}
          activeOutlineColor={theme.colors.primary}
        />

        <TextInput
          mode="outlined"
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPw}
          style={styles.input}
          left={<TextInput.Icon icon="lock-outline" />}
          right={<TextInput.Icon icon={showPw ? 'eye-off' : 'eye'} onPress={() => setShowPw(!showPw)} />}
          outlineColor={theme.colors.outline}
          activeOutlineColor={theme.colors.primary}
        />

        <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotRow}>
          <Text style={[styles.forgotText, { color: theme.colors.primary }]}>Forgot password?</Text>
        </TouchableOpacity>

        <Button
          mode="contained"
          onPress={handleSignIn}
          loading={loading}
          disabled={loading}
          style={styles.cta}
          contentStyle={{ paddingVertical: 4 }}
        >
          Sign In
        </Button>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.colors.onSurfaceVariant }]}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => router.replace('/register')}>
            <Text style={[styles.footerLink, { color: theme.colors.primary }]}>Sign up</Text>
          </TouchableOpacity>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Snackbar visible={showSnack} onDismiss={() => setShowSnack(false)} duration={2500}>{snack}</Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  closeRow: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 8 },
  closeBtn: { borderRadius: 20, overflow: 'hidden' },
  content: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 24 },
  heading: { fontSize: 28, fontWeight: '700' },
  sub: { fontSize: 15, marginTop: 4, marginBottom: 28 },
  input: { marginBottom: 14 },
  forgotRow: { alignItems: 'flex-end', marginBottom: 24 },
  forgotText: { fontSize: 13 },
  cta: { borderRadius: 12 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '600' },
});
