import React, { useContext, useEffect, useState } from "react";
import GradientBackground from "../components/GradientBackground";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import { AuthContext } from "../context/AuthContext";
import { Colors } from "../theme/colors";

export default function AuthScreen() {
  const {
    login,
    register,
    verifyEmail,
    resendOtp,
    forgotPassword,
    resetPassword,
  } = useContext(AuthContext);

  const [mode, setMode] = useState("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    const update = () => {
      setCooldown(
        Math.max(0, Math.ceil((resendAvailableAt - Date.now()) / 1000)),
      );
    };

    update();

    const timer = setInterval(update, 1000);

    return () => clearInterval(timer);
  }, [resendAvailableAt]);

  const startCooldown = (seconds = 60) => {
    setCooldown(seconds);
    setResendAvailableAt(Date.now() + seconds * 1000);
  };

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setMessage("");
    setOtp("");
    setPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setResendAvailableAt(0);
    setCooldown(0);
  };

  const submit = async () => {
    if (loading) return;

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const normalizedEmail = email.trim().toLowerCase();

      if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
        throw new Error("Enter a valid email address.");
      }

      // LOGIN
      if (mode === "login") {
        if (!password) {
          throw new Error("Enter your password.");
        }

        const result = await login({
          email: normalizedEmail,
          password,
        });

        if (result.verificationRequired) {
          setMode("verify");
          setOtp("");

          setMessage("Please verify your email before continuing.");

          try {
            const sent = await resendOtp({
              email: normalizedEmail,
              password,
              purpose: "verification",
            });

            startCooldown(sent.resendAfter || 60);

            setMessage("A verification code has been sent to your email.");
          } catch (err) {
            setError(err.message);
          }
        }

        return;
      }

      // REGISTRATION
      if (mode === "register") {
        if (!name.trim()) {
          throw new Error("Enter your name.");
        }

        if (password.length < 8) {
          throw new Error("Password must be at least 8 characters.");
        }

        const result = await register({
          name: name.trim(),
          email: normalizedEmail,
          password,
        });

        setMode("verify");
        setOtp("");

        startCooldown(result.resendAfter || 60);

        setMessage("A verification code has been sent to your email.");

        return;
      }

      // VERIFY EMAIL
      if (mode === "verify") {
        if (!/^\d{6}$/.test(otp)) {
          throw new Error("Enter the six-digit OTP.");
        }

        await verifyEmail({
          name: name.trim(),
          email: normalizedEmail,
          password,
          otp,
        });

        return;
      }

      // FORGOT PASSWORD
      if (mode === "forgot") {
        const result = await forgotPassword({
          email: normalizedEmail,
        });

        setMode("reset");
        setOtp("");

        startCooldown(result.resendAfter || 60);

        setMessage(
          "If an account exists with this email, a verification code will be sent.",
        );

        return;
      }

      // RESET PASSWORD
      if (mode === "reset") {
        if (!/^\d{6}$/.test(otp)) {
          throw new Error("Enter the six-digit OTP.");
        }

        if (newPassword.length < 8) {
          throw new Error("Password must be at least 8 characters.");
        }

        if (newPassword !== confirmPassword) {
          throw new Error("Passwords do not match.");
        }

        await resetPassword({
          email: normalizedEmail,
          otp,
          newPassword,
        });

        changeMode("login");

        setMessage(
          "Password reset successfully. Log in with your new password.",
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (loading || cooldown > 0) return;

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const result = await resendOtp({
        email: email.trim().toLowerCase(),
        purpose: mode === "reset" ? "reset" : "verification",
        ...(mode === "verify" ? { password } : {}),
      });

      setOtp("");

      startCooldown(result.resendAfter || 60);

      setMessage(
        mode === "reset"
          ? "If the account exists, a new code will be sent."
          : "A new verification code has been sent.",
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const buttonLabels = {
    login: "Log in",
    register: "Create account",
    verify: "Verify email",
    forgot: "Send verification code",
    reset: "Reset password",
  };

  const headings = {
    verify: "Verify your email",
    forgot: "Forgot password?",
    reset: "Reset your password",
  };

  const showOtp = mode === "verify" || mode === "reset";

  return (
    <GradientBackground>
      <KeyboardAvoidingView
        style={styles.wrapper}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <Text style={styles.brand}>Fitsync</Text>

          <Text style={styles.subtitle}>Your wellness, in rhythm.</Text>

          {headings[mode] && (
            <Text style={styles.heading}>{headings[mode]}</Text>
          )}

          {mode === "forgot" && (
            <Text style={styles.description}>
              Enter your registered email address to reset your password.
            </Text>
          )}

          {showOtp && (
            <Text style={styles.description}>
              Enter the six-digit verification code sent to {email}.
            </Text>
          )}

          {mode === "register" && (
            <TextInput
              style={styles.input}
              placeholder="Name"
              value={name}
              onChangeText={setName}
              editable={!loading}
            />
          )}

          {!showOtp && (
            <TextInput
              style={styles.input}
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              editable={!loading}
            />
          )}

          {(mode === "login" || mode === "register") && (
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              editable={!loading}
            />
          )}

          {mode === "login" && (
            <TouchableOpacity
              disabled={loading}
              onPress={() => changeMode("forgot")}
            >
              <Text style={styles.forgot}>Forgot password?</Text>
            </TouchableOpacity>
          )}

          {showOtp && (
            <TextInput
              style={[styles.input, styles.otpInput]}
              placeholder="000000"
              value={otp}
              onChangeText={(value) =>
                setOtp(value.replace(/\D/g, "").slice(0, 6))
              }
              keyboardType="number-pad"
              maxLength={6}
              editable={!loading}
            />
          )}

          {mode === "reset" && (
            <>
              <TextInput
                style={styles.input}
                placeholder="New password"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
                autoCapitalize="none"
                editable={!loading}
              />

              <TextInput
                style={styles.input}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                autoCapitalize="none"
                editable={!loading}
              />
            </>
          )}

          {!!error && <Text style={styles.error}>{error}</Text>}

          {!!message && <Text style={styles.message}>{message}</Text>}

          <TouchableOpacity
            style={[styles.button, loading && styles.disabled]}
            disabled={loading}
            onPress={submit}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>{buttonLabels[mode]}</Text>
            )}
          </TouchableOpacity>

          {showOtp && (
            <TouchableOpacity
              disabled={loading || cooldown > 0}
              onPress={handleResend}
            >
              <Text style={[styles.switch, cooldown > 0 && styles.muted]}>
                {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
              </Text>
            </TouchableOpacity>
          )}

          {mode === "login" ? (
            <TouchableOpacity
              disabled={loading}
              onPress={() => changeMode("register")}
            >
              <Text style={styles.switch}>New here? Create an account</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              disabled={loading}
              onPress={() => changeMode("login")}
            >
              <Text style={styles.switch}>
                {mode === "register"
                  ? "Already have an account? Log in"
                  : "Back to login"}
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: "transparent",
  },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    gap: 14,
  },
  brand: {
    fontSize: 42,
    fontWeight: "900",
    color: Colors.textPrimary,
    textAlign: "center",
  },
  subtitle: {
    textAlign: "center",
    color: Colors.textSecondary,
    marginBottom: 20,
  },
  heading: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.textPrimary,
    textAlign: "center",
  },
  description: {
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 21,
  },
  input: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    fontSize: 16,
    color: Colors.textPrimary,
  },
  otpInput: {
    textAlign: "center",
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: 10,
    color: Colors.textPrimary,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 15,
  },
  buttonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontWeight: "700",
  },
  switch: {
    color: Colors.secondary,
    textAlign: "center",
    paddingVertical: 5,
    fontWeight: "600",
  },
  forgot: {
    color: Colors.secondary,
    textAlign: "right",
    fontWeight: "600",
  },
  error: {
    color: "#CC3333",
    textAlign: "center",
    lineHeight: 20,
  },
  message: {
    color: "#287A50",
    textAlign: "center",
    lineHeight: 20,
  },
  muted: {
    color: Colors.textSecondary,
  },
  disabled: {
    opacity: 0.6,
  },
});