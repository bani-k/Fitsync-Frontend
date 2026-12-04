import React, { useContext } from "react";
import { ScrollView, Text, StyleSheet } from "react-native";
import { AuthContext } from "../context/AuthContext";
import { Colors } from "../theme/colors";
import FitnessProfileForm from "../components/FitnessProfileForm";
import GradientBackground from "../components/GradientBackground";

export default function OnboardingScreen() {
  const { user, updateUser } = useContext(AuthContext);

  return (
    <GradientBackground>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={styles.brand}>Fitsync</Text>

        <Text style={styles.title}>Let's set your starting point</Text>

        <Text style={styles.subtitle}>
          Your details help us calculate your calorie target and choose your
          starting workout level.
        </Text>

        <FitnessProfileForm
          user={user}
          onSave={updateUser}
          submitLabel="Complete onboarding"
        />
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  content: {
    padding: 24,
    paddingBottom: 48,
  },
  brand: {
    color: Colors.secondary,
    fontSize: 24,
    fontWeight: "900",
    marginBottom: 8,
  },
  title: {
    fontSize: 27,
    fontWeight: "800",
    color: Colors.textPrimary,
  },
  subtitle: {
    color: Colors.textSecondary,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 12,
  },
});
