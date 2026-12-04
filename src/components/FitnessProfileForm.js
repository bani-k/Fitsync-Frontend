import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Colors } from "../theme/colors";

const LEVELS = [
  "Sedentary",
  "Lightly Active",
  "Moderately Active",
  "High",
  "Very High",
];
const GOALS = [
  { value: "loss", label: "Lose weight" },
  { value: "gain", label: "Gain weight" },
  { value: "maintain", label: "Maintain weight" },
];
const INJURIES = [
  { category: "upper", label: "Upper body" },
  { category: "lower", label: "Lower body" },
];
const initial = (user) => ({
  age: user?.age == null ? "" : String(user.age),
  sex: user?.sex || "",
  heightCm: user?.heightCm == null ? "" : String(user.heightCm),
  weightKg: user?.weightKg == null ? "" : String(user.weightKg),
  weightGoal: user?.weightGoal || "",
  activityLevel: Number(user?.activityLevel) || 0,
  averageDailySteps:
    user?.averageDailySteps == null ? "" : String(user.averageDailySteps),
  injuries: [
    ...new Set(
      (user?.injuries || []).filter((x) => !x.healed).map((x) => x.category),
    ),
  ]
    .filter((category) => INJURIES.some((x) => x.category === category))
    .map((category) => ({ category })),
});

export default function FitnessProfileForm({
  user,
  onSave,
  submitLabel = "Continue",
  showName = false,
}) {
  const [form, setForm] = useState(() => initial(user));
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setForm(initial(user));
    setName(user?.name || "");
  }, [user]);
  const change = (key, value) =>
    setForm((previous) => ({ ...previous, [key]: value }));
  const toggleInjury = (category) =>
    setForm((previous) => ({
      ...previous,
      injuries: previous.injuries.some((x) => x.category === category)
        ? previous.injuries.filter((x) => x.category !== category)
        : [...previous.injuries, { category }],
    }));
  const save = async () => {
    setError("");
    const age = Number(form.age),
      heightCm = Number(form.heightCm),
      weightKg = Number(form.weightKg);
    if (showName && !name.trim()) return setError("Enter your name.");
    if (!Number.isInteger(age) || age < 13 || age > 60)
      return setError("Enter an age between 13 and 60.");
    if (!["male", "female"].includes(form.sex))
      return setError("Select a sex for the calorie calculation.");
    if (!Number.isFinite(heightCm) || heightCm < 80 || heightCm > 250)
      return setError("Enter a height between 80 and 250 cm.");
    if (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 400)
      return setError("Enter a weight between 20 and 400 kg.");
    if (!form.weightGoal) return setError("Select your weight goal.");
    if (form.activityLevel < 1 || form.activityLevel > 5)
      return setError("Select your activity level.");
    const needsSteps = form.activityLevel >= 4;
    const steps = Number(form.averageDailySteps);
    if (needsSteps && (!Number.isInteger(steps) || steps < 1 || steps > 100000))
      return setError("Enter your average daily steps.");
    const updates = {
      age,
      sex: form.sex,
      heightCm,
      weightKg,
      weightGoal: form.weightGoal,
      activityLevel: form.activityLevel,
      averageDailySteps: needsSteps ? steps : null,
      injuries: form.injuries,
      ...(showName ? { name: name.trim() } : {}),
    };
    try {
      setSaving(true);
      await onSave(updates);
    } catch (e) {
      setError(e.message || "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };
  const choice = (label, active, onPress, key) => (
    <TouchableOpacity
      key={key || label}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.choice, active && styles.active]}
    >
      <Text style={[styles.choiceText, active && styles.activeText]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
  return (
    <View style={styles.form}>
      {showName && (
        <>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
          />
        </>
      )}
      <Text style={styles.label}>Age</Text>
      <TextInput
        style={styles.input}
        value={form.age}
        onChangeText={(v) => change("age", v)}
        keyboardType="number-pad"
        placeholder="Age in years"
      />
      <Text style={styles.label}>Sex (for calorie calculation)</Text>
      <View style={styles.choices}>
        {choice("Male", form.sex === "male", () => change("sex", "male"))}
        {choice("Female", form.sex === "female", () => change("sex", "female"))}
      </View>
      <Text style={styles.label}>Height (cm)</Text>
      <TextInput
        style={styles.input}
        value={form.heightCm}
        onChangeText={(v) => change("heightCm", v)}
        keyboardType="decimal-pad"
        placeholder="e.g. 170"
      />
      <Text style={styles.label}>Weight (kg)</Text>
      <TextInput
        style={styles.input}
        value={form.weightKg}
        onChangeText={(v) => change("weightKg", v)}
        keyboardType="decimal-pad"
        placeholder="e.g. 65"
      />
      <Text style={styles.label}>Weight goal</Text>
      <View style={styles.choices}>
        {GOALS.map((g) =>
          choice(
            g.label,
            form.weightGoal === g.value,
            () => change("weightGoal", g.value),
            g.value,
          ),
        )}
      </View>
      <Text style={styles.label}>Activity level</Text>
      <View style={styles.choices}>
        {LEVELS.map((label, index) =>
          choice(
            label,
            form.activityLevel === index + 1,
            () => change("activityLevel", index + 1),
            label,
          ),
        )}
      </View>
      {form.activityLevel >= 4 && (
        <>
          <Text style={styles.label}>Average daily steps</Text>
          <TextInput
            style={styles.input}
            value={form.averageDailySteps}
            onChangeText={(v) => change("averageDailySteps", v)}
            keyboardType="number-pad"
            placeholder="Enter your average steps"
          />
        </>
      )}
      <Text style={styles.label}>Do you have any current injuries?</Text>
      <Text style={styles.hint}>
        Select the affected regions. Leave all unselected if none.
      </Text>
      <View style={styles.choices}>
        {INJURIES.map((group) =>
          choice(
            group.label,
            form.injuries.some((x) => x.category === group.category),
            () => toggleInjury(group.category),
            group.category,
          ),
        )}
        {choice(
          "No injuries",
          form.injuries.length === 0,
          () => change("injuries", []),
          "none",
        )}
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <TouchableOpacity
        accessibilityRole="button"
        disabled={saving}
        onPress={save}
        style={[styles.submit, saving && { opacity: 0.6 }]}
      >
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitText}>{submitLabel}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
const styles = StyleSheet.create({
  form: {
    gap: 10,
  },
  label: {
    fontWeight: "700",
    color: Colors.textPrimary,
    marginTop: 8,
  },
  hint: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 11,
    padding: 13,
    color: Colors.textPrimary,
  },
  choices: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  choice: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 13,
  },
  active: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  choiceText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  activeText: {
    color: "#FFFFFF",
  },
  injuryGroup: {
    gap: 8,
    marginTop: 4,
  },
  groupTitle: {
    fontWeight: "600",
    color: Colors.textPrimary,
  },
  submit: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 16,
    marginTop: 14,
    alignItems: "center",
  },
  submitText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  error: {
    color: "#B22",
  },
});