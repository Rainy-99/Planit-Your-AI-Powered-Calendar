// app/register.jsx
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, TextInput, Button, Snackbar, IconButton } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { register } from '../services/auth';

export default function RegisterPage() {
  const theme  = useTheme();
  const router = useRouter();
  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [password, setPw]     = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);
  const [snack, setSnack]     = useState('');
  const [showSnack, setShowSnack] = useState(false);

  async function handleRegister() {
    if (!name || !email || !password || !confirm) { setSnack('Please fill all fields.'); setShowSnack(true); return; }
    if (password !== confirm) { setSnack('Passwords do not match.'); setShowSnack(true); return; }
    if (password.length < 6)  { setSnack('Password must be at least 6 characters.'); setShowSnack(true); return; }
    setLoading(true);
    try {
      await register(email.trim(), password, name.trim());
      router.back();
    } catch (e) {
      setSnack(e.message || 'Registration failed.');
      setShowSnack(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.closeRow}>
        <View style={{ flex: 1 }} />
        <View style={[styles.closeBtn, { backgroundColor: theme.colors.surfaceVariant }]}>
          <IconButton icon="close" size={18} onPress={() => router.back()} iconColor={theme.colors.onSurface} />
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={[styles.heading, { color: theme.colors.onSurface }]}>Sign up</Text>
        <Text style={[styles.sub, { color: theme.colors.onSurfaceVariant }]}>Create your account</Text>

        <TextInput mode="outlined" label="Full Name" value={name} onChangeText={setName}
          style={styles.input} left={<TextInput.Icon icon="account-outline" />}
          outlineColor={theme.colors.outline} activeOutlineColor={theme.colors.primary} />

        <TextInput mode="outlined" label="Email" value={email} onChangeText={setEmail}
          keyboardType="email-address" autoCapitalize="none" style={styles.input}
          left={<TextInput.Icon icon="email-outline" />}
          outlineColor={theme.colors.outline} activeOutlineColor={theme.colors.primary} />

        <TextInput mode="outlined" label="Password" value={password} onChangeText={setPw}
          secureTextEntry={!showPw} style={styles.input}
          left={<TextInput.Icon icon="lock-outline" />}
          right={<TextInput.Icon icon={showPw ? 'eye-off' : 'eye'} onPress={() => setShowPw(!showPw)} />}
          outlineColor={theme.colors.outline} activeOutlineColor={theme.colors.primary} />

        <TextInput mode="outlined" label="Confirm Password" value={confirm} onChangeText={setConfirm}
          secureTextEntry={!showPw} style={styles.input}
          left={<TextInput.Icon icon="lock-check-outline" />}
          outlineColor={theme.colors.outline} activeOutlineColor={theme.colors.primary} />

        <Button mode="contained" onPress={handleRegister} loading={loading} disabled={loading}
          style={styles.cta} contentStyle={{ paddingVertical: 4 }}>
          Create Account
        </Button>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.colors.onSurfaceVariant }]}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.replace('/login')}>
            <Text style={[styles.footerLink, { color: theme.colors.primary }]}>Sign in</Text>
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
  cta: { borderRadius: 12 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '600' },
});
