import * as Google from "expo-auth-session/providers/google";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../lib/auth";
import {
  API_URL,
  GOOGLE_ANDROID_CLIENT_ID,
  GOOGLE_IOS_CLIENT_ID,
  GOOGLE_WEB_CLIENT_ID,
  PREVIEW_ENABLED,
  PRIVACY_URL,
  TERMS_URL,
} from "../lib/config";
import { EMAIL_RE, browserSignInUrl, codeFromRedirect, createPkce } from "../lib/sign-in";
import { useTheme } from "../lib/theme-context";

WebBrowser.maybeCompleteAuthSession();

const NATIVE_GOOGLE_READY = Boolean(GOOGLE_IOS_CLIENT_ID || GOOGLE_ANDROID_CLIENT_ID);

type EmailStep = { step: "closed" } | { step: "email" } | { step: "code"; email: string };

export default function Login() {
  const { signInWithGoogleIdToken, signInWithBrowserCode, requestEmailCode, signInWithEmailCode, startPreview } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [emailFlow, setEmailFlow] = useState<EmailStep>({ step: "closed" });
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    iosClientId: GOOGLE_IOS_CLIENT_ID ?? "unset",
    androidClientId: GOOGLE_ANDROID_CLIENT_ID ?? "unset",
    webClientId: GOOGLE_WEB_CLIENT_ID ?? "unset",
  });

  async function run(task: () => Promise<void>) {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (response?.type !== "success") return;
    const idToken = response.params.id_token;
    if (!idToken) {
      setError("Google did not return an ID token");
      return;
    }
    void run(() => signInWithGoogleIdToken(idToken));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response, signInWithGoogleIdToken]);

  async function signInWithBrowser() {
    setError(null);
    const { verifier, challenge } = await createPkce();
    const redirect = Linking.createURL("auth");
    const result = await WebBrowser.openAuthSessionAsync(browserSignInUrl(API_URL, redirect, challenge), redirect);
    if (result.type !== "success") return;
    const oneTimeCode = codeFromRedirect(result.url);
    if (!oneTimeCode) {
      setError("Sign-in didn\u2019t finish. Try again.");
      return;
    }
    await run(() => signInWithBrowserCode(oneTimeCode, verifier));
  }

  function sendCode() {
    const address = email.trim().toLowerCase();
    if (!EMAIL_RE.test(address)) {
      setError("Enter a valid email address.");
      return;
    }
    void run(async () => {
      await requestEmailCode(address);
      setCode("");
      setEmailFlow({ step: "code", email: address });
      setNotice(`We sent a 6-digit code to ${address}.`);
    });
  }

  function confirmCode() {
    if (emailFlow.step !== "code") return;
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit code from the email.");
      return;
    }
    void run(() => signInWithEmailCode(emailFlow.email, code));
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.wrap,
        { backgroundColor: colors.bg, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
      style={{ flex: 1, backgroundColor: colors.bg }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.logo, { color: colors.accent }]}>NEON</Text>
      <Text style={[styles.tag, { color: colors.muted }]}>Your shows, in your pocket.</Text>
      {busy ? (
        <ActivityIndicator color={colors.accent} accessibilityLabel="Signing in" />
      ) : emailFlow.step === "closed" ? (
        <>
          <Pressable onPress={() => void signInWithBrowser()} style={[styles.btn, { backgroundColor: colors.accent }]} accessibilityRole="button">
            <Text style={[styles.btnText, { color: colors.onAccent }]}>Continue with Google</Text>
          </Pressable>
          <Pressable onPress={() => { setError(null); setEmailFlow({ step: "email" }); }} style={[styles.btnOutline, { borderColor: colors.accent }]} accessibilityRole="button">
            <Text style={[styles.btnOutlineText, { color: colors.accent }]}>Continue with email</Text>
          </Pressable>
          {NATIVE_GOOGLE_READY ? (
            <Pressable
              disabled={!request}
              onPress={() => {
                setError(null);
                void promptAsync();
              }}
              style={[styles.alt, !request && { opacity: 0.5 }]}
              accessibilityRole="button"
            >
              <Text style={[styles.altText, { color: colors.muted }]}>Use native Google sign-in</Text>
            </Pressable>
          ) : null}
          {PREVIEW_ENABLED ? (
            <Pressable onPress={() => void startPreview()} style={styles.alt} accessibilityRole="button" accessibilityLabel="Preview the app without signing in">
              <Text style={[styles.altText, { color: colors.muted }]}>Preview the app without signing in</Text>
            </Pressable>
          ) : null}
        </>
      ) : emailFlow.step === "email" ? (
        <View style={styles.form}>
          <Text style={[styles.label, { color: colors.text }]}>Your email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            accessibilityLabel="Email address"
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            onSubmitEditing={sendCode}
          />
          <Pressable onPress={sendCode} style={[styles.btn, { backgroundColor: colors.accent }]} accessibilityRole="button">
            <Text style={[styles.btnText, { color: colors.onAccent }]}>Send me a code</Text>
          </Pressable>
          <Text style={[styles.hint, { color: colors.muted }]}>New here? This creates your account. No password needed.</Text>
          <Pressable onPress={() => { setError(null); setEmailFlow({ step: "closed" }); }} style={styles.alt} accessibilityRole="button">
            <Text style={[styles.altText, { color: colors.muted }]}>Back</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.form}>
          <Text style={[styles.label, { color: colors.text }]}>Code from the email</Text>
          <TextInput
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
            placeholder="123456"
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            accessibilityLabel="Sign-in code"
            style={[styles.input, styles.codeInput, { borderColor: colors.border, color: colors.text }]}
            maxLength={6}
            onSubmitEditing={confirmCode}
          />
          <Pressable onPress={confirmCode} style={[styles.btn, { backgroundColor: colors.accent }]} accessibilityRole="button">
            <Text style={[styles.btnText, { color: colors.onAccent }]}>Sign in</Text>
          </Pressable>
          <Pressable onPress={sendCode} style={styles.alt} accessibilityRole="button">
            <Text style={[styles.altText, { color: colors.muted }]}>Send a new code</Text>
          </Pressable>
          <Pressable onPress={() => { setError(null); setNotice(null); setEmailFlow({ step: "email" }); }} style={styles.alt} accessibilityRole="button">
            <Text style={[styles.altText, { color: colors.muted }]}>Use a different email</Text>
          </Pressable>
        </View>
      )}
      {notice ? <Text style={[styles.notice, { color: colors.text }]}>{notice}</Text> : null}
      {error ? <Text style={[styles.error, { color: colors.danger }]} accessibilityRole="alert">{error}</Text> : null}
      <Text style={[styles.legal, { color: colors.muted }]}>
        By continuing you agree to the{" "}
        <Text style={styles.link} onPress={() => void WebBrowser.openBrowserAsync(TERMS_URL)}>Terms</Text> and{" "}
        <Text style={styles.link} onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_URL)}>Privacy Policy</Text>.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 14 },
  logo: { fontSize: 48, fontWeight: "900", letterSpacing: 6 },
  tag: { marginBottom: 20 },
  form: { width: "100%", maxWidth: 360, alignItems: "stretch", gap: 12 },
  label: { fontWeight: "600" },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  codeInput: { fontSize: 24, letterSpacing: 8, textAlign: "center" },
  btn: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 10, alignItems: "center", minWidth: 260 },
  btnText: { fontWeight: "700", fontSize: 16 },
  btnOutline: { borderWidth: 1, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 10, alignItems: "center", minWidth: 260 },
  btnOutlineText: { fontWeight: "700", fontSize: 16 },
  alt: { paddingHorizontal: 16, paddingVertical: 8, alignItems: "center" },
  altText: { textDecorationLine: "underline" },
  hint: { fontSize: 13, textAlign: "center" },
  notice: { textAlign: "center" },
  error: { textAlign: "center" },
  legal: { fontSize: 12, textAlign: "center", marginTop: 16, maxWidth: 320 },
  link: { textDecorationLine: "underline" },
});
