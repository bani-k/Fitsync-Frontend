import React, { useCallback, useContext, useState } from "react";
import GradientBackground from "../components/GradientBackground";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
  Image,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { AuthContext } from "../context/AuthContext";
import { api, IMAGE_BASE_URL } from "../services/api";
import { Colors } from "../theme/colors";
import CheckinPrompts from "../components/CheckinPrompts";

export default function WorkoutScreen() {
  const { updateUser } = useContext(AuthContext);

  const [plan, setPlan] = useState(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false);

  const [completed, setCompleted] = useState(false),
    [rpe, setRpe] = useState(""),
    [maxHeartRate, setMaxHeartRate] = useState("");

  const [expanded, setExpanded] = useState({});

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setCompleted(false);
      setExpanded({});
      setRpe("");
      setMaxHeartRate("");
      setPlan(await api.getWorkout());
    } catch (e) {
      setError(e.message);
      setPlan(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const finish = async () => {
    const effort = Number(rpe),
      heart = Number(maxHeartRate);

    if (!Number.isInteger(effort) || effort < 1 || effort > 10)
      return Alert.alert("RPE required", "Enter your RPE from 1 to 10.");

    if (!Number.isInteger(heart) || heart < 40 || heart > 240)
      return Alert.alert(
        "Maximum heart rate required",
        "Enter the highest heart rate you measured during the workout, in BPM.",
      );

    try {
      setSaving(true);
      setError("");

      const result = await api.saveWorkout({
        ...plan,
        rpe: effort,
        maxHeartRate: heart,
      });

      setCompleted(true);

      setPlan({
        blocked: true,
        blockReason: "completed_today",
        message:
          "You've completed today's workout. Come back tomorrow for your next session.",
      });

      if (result.progression?.promoted)
        Alert.alert(
          "Activity level increased",
          `You advanced to level ${result.progression.activityLevel}. Your next workout will use the new tier.`,
        );
      else Alert.alert("Workout saved", "Your feedback has been recorded.");

      await updateUser({});
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <GradientBackground>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={styles.heading}>Your workout</Text>

        <Text style={styles.sub}>
          Your activity level determines your workout. Complete your session and
          enter the required feedback manually.
        </Text>

        <CheckinPrompts />

        <TouchableOpacity
          style={styles.button}
          onPress={load}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Refresh recommendation</Text>
        </TouchableOpacity>

        {loading && <ActivityIndicator color={Colors.primary} />}

        {!!error && <Text style={styles.error}>{error}</Text>}

        {!loading && plan?.blocked && (
          <View style={styles.card}>
            <Text style={styles.title}>
              {plan.blockReason === "completed_today"
                ? "Workout completed for today"
                : "Workout unavailable"}
            </Text>

            <Text>{plan.message}</Text>

            {plan.blockReason !== "completed_today" &&
              plan.waitMinutesRemaining > 0 && (
                <Text>
                  Try again in about {plan.waitMinutesRemaining} minutes.
                </Text>
              )}
          </View>
        )}

        {!loading && plan && !plan.blocked && (
          <>
            <View style={styles.card}>
              <Text style={styles.title}>{plan.title}</Text>

              <Text>Duration: approximately {plan.targetDuration} minutes</Text>

              <Text>Target RPE: {plan.targetRpe || "6–7"}</Text>

              <Text>Activity level: {plan.activityLevel}</Text>

              {plan.sets != null && (
                <Text style={styles.title}>
                  {plan.sets} sets × {plan.reps} reps per exercise
                </Text>
              )}
            </View>

            {plan.exercises.map((x, i) => (
              <View style={styles.card} key={`${x.name}-${i}`}>
                <Text style={styles.title}>
                  {i + 1}. {x.name}
                </Text>

                <Text>{x.category}</Text>

                {plan.sets == null && (
                  <Text>
                    {x.durationMinutes
                      ? `${x.durationMinutes} minutes`
                      : `${x.sets} sets × ${x.reps} reps`}
                  </Text>
                )}

                <Text>Rest: {x.restSeconds} seconds</Text>

                <TouchableOpacity
                  onPress={() =>
                    setExpanded((prev) => ({
                      ...prev,
                      [i]: !prev[i],
                    }))
                  }
                >
                  <Text style={styles.link}>
                    {expanded[i] ? "Hide instructions" : "How to do it"}
                  </Text>
                </TouchableOpacity>

                {expanded[i] && (
                  <View style={styles.instructionContainer}>
                    {!!x.description && (
                      <Text style={styles.instructions}>{x.description}</Text>
                    )}

                    {(Array.isArray(x.instructions) ? x.instructions : []).map(
                      (step, j) => (
                        <Text key={j} style={styles.instructions}>
                          {j + 1}. {step}
                        </Text>
                      ),
                    )}

                    {(x.images || [])
                      .filter((img) => img?.path)
                      .map((img, j) => (
                        <View
                          key={`${img.path}-${j}`}
                          style={styles.imageContainer}
                        >
                          <Text style={styles.imageLabel}>{img.label}</Text>

                          <Image
                            source={{
                              uri: `${IMAGE_BASE_URL}/${img.path.replace(
                                /^\/+/,
                                "",
                              )}`,
                            }}
                            style={styles.exerciseImage}
                            resizeMode="contain"
                          />
                        </View>
                      ))}
                  </View>
                )}
              </View>
            ))}

            <Text style={styles.sub}>
              Stop exercises that cause pain. Injury templates are general
              guidance, not individualized medical clearance.
            </Text>

            {!completed && (
              <View style={styles.card}>
                <Text style={styles.title}>
                  Post-workout feedback (required)
                </Text>

                <Text>
                  Rate of perceived exertion RPE (1–10, 1- Minimal effort and 10
                  - All-out exertion)
                </Text>

                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  placeholder="How hard was the workout?"
                  value={rpe}
                  onChangeText={setRpe}
                />

                <Text>Maximum heart rate (BPM)</Text>

                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  placeholder="Highest heart rate you measured"
                  value={maxHeartRate}
                  onChangeText={setMaxHeartRate}
                />

                <Text style={styles.sub}>
                  Enter both yourself; Fitsync does not read wearables.
                </Text>

                <TouchableOpacity
                  disabled={saving}
                  style={[styles.button, saving && { opacity: 0.5 }]}
                  onPress={finish}
                >
                  <Text style={styles.buttonText}>
                    {saving ? "Saving..." : "Complete and save workout"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {completed && (
              <View style={styles.card}>
                <Text style={styles.title}>Workout saved</Text>

                <Text>
                  Your next recommendation will use your updated workout
                  history.
                </Text>
              </View>
            )}
          </>
        )}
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
    padding: 20,
    gap: 12,
    paddingBottom: 45,
  },
  heading: {
    fontSize: 27,
    fontWeight: "800",
    color: Colors.textPrimary,
  },
  sub: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  card: {
    backgroundColor: Colors.card,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 9,
  },
  title: {
    fontWeight: "800",
    fontSize: 17,
    color: Colors.textPrimary,
  },
  button: {
    backgroundColor: Colors.primary,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  link: {
    color: Colors.secondary,
    fontWeight: "700",
    paddingVertical: 7,
  },
  instructions: {
    lineHeight: 20,
    color: Colors.textPrimary,
  },
  instructionContainer: {
    gap: 8,
  },
  imageContainer: {
    gap: 6,
    marginTop: 8,
    alignItems: "center",
  },
  imageLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.textSecondary,
    textAlign: "center",
  },
  exerciseImage: {
    width: "100%",
    height: 220,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    color: Colors.textPrimary,
  },
  error: {
    color: "#B22",
  },
});