import React, { useCallback, useState } from "react";
import GradientBackground from "../components/GradientBackground";
import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../services/api";
import { Colors } from "../theme/colors";

const TABS = ["Workouts", "Meals", "Calories"];
const fmtDate = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};
const fmtTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
};
const kcal = (value) =>
  `${Math.round(Number(value) || 0).toLocaleString("en-IN")} kcal`;

function WorkoutCard({ workout, expanded, onToggle }) {
  const exercises = Array.isArray(workout.exercises) ? workout.exercises : [];
  return (
    <View style={styles.card}>
      <TouchableOpacity
        onPress={onToggle}
        activeOpacity={0.8}
        accessibilityRole="button"
      >
        <View style={styles.cardHeader}>
          <View style={styles.grow}>
            <Text style={styles.cardTitle}>
              {workout.title || "Completed workout"}
            </Text>
            <Text style={styles.muted}>
              {fmtDate(workout.performedAt)} · {fmtTime(workout.performedAt)}
            </Text>
          </View>
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={19}
            color={Colors.primary}
          />
        </View>
        <View style={styles.metrics}>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{exercises.length}</Text>
            <Text style={styles.metricLabel}>Exercises</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>
              {workout.rpe != null ? `${workout.rpe}/10` : "—"}
            </Text>
            <Text style={styles.metricLabel}>RPE</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>
              {workout.maxHeartRate != null ? `${workout.maxHeartRate}` : "—"}
            </Text>
            <Text style={styles.metricLabel}>Max HR · bpm</Text>
          </View>
        </View>
        <Text style={styles.expandHint}>
          {expanded ? "Hide exercises" : "View exercises"}
        </Text>
      </TouchableOpacity>
      {expanded && (
        <View style={styles.expanded}>
          {exercises.length ? (
            exercises.map((exercise, index) => {
              const amount = exercise.durationMinutes
                ? `${exercise.durationMinutes} min`
                : exercise.sets && exercise.reps != null
                  ? `${exercise.sets} sets × ${exercise.reps} reps`
                  : exercise.sets
                    ? `${exercise.sets} sets`
                    : "Details not recorded";
              return (
                <View
                  key={`${exercise.name}-${index}`}
                  style={styles.exerciseRow}
                >
                  <Text style={styles.exerciseNumber}>{index + 1}</Text>
                  <View style={styles.grow}>
                    <Text style={styles.itemName}>{exercise.name}</Text>
                    <Text style={styles.muted}>
                      {amount}
                      {exercise.restSeconds
                        ? ` · ${exercise.restSeconds}s rest`
                        : ""}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={styles.muted}>No exercise details recorded.</Text>
          )}
        </View>
      )}
    </View>
  );
}

function MealCard({ meal, expanded, onToggle }) {
  const items = Array.isArray(meal.items) ? meal.items : [];
  return (
    <View style={styles.card}>
      <TouchableOpacity
        onPress={onToggle}
        activeOpacity={0.8}
        accessibilityRole="button"
      >
        <View style={styles.cardHeader}>
          <View style={styles.grow}>
            <Text style={styles.cardTitle}>{kcal(meal.totals?.calories)}</Text>
            <Text style={styles.muted}>
              {fmtDate(meal.loggedAt)} · {fmtTime(meal.loggedAt)}
            </Text>
            <Text
              style={styles.preview}
              numberOfLines={expanded ? undefined : 2}
            >
              {items
                .map((i) => i.foodName || i.name)
                .filter(Boolean)
                .join(", ") || "Meal logged"}
            </Text>
          </View>
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={19}
            color={Colors.primary}
          />
        </View>
      </TouchableOpacity>
      {expanded && (
        <View style={styles.expanded}>
          {items.map((item, index) => (
            <View key={index} style={styles.mealRow}>
              <Text style={[styles.itemName, styles.grow]}>
                {item.foodName || item.name || "Food item"}
              </Text>
              {item.calories != null ? (
                <Text style={styles.muted}>{kcal(item.calories)}</Text>
              ) : null}
            </View>
          ))}
          <Text style={styles.muted}>
            Protein {Math.round(Number(meal.totals?.protein) || 0)}g · Carbs{" "}
            {Math.round(Number(meal.totals?.carbs) || 0)}g · Fat{" "}
            {Math.round(Number(meal.totals?.fat) || 0)}g
          </Text>
        </View>
      )}
    </View>
  );
}

function CaloriesCard({ day }) {
  const target = Number(day.targetCalories) || 0;
  const total = Number(day.calories) || 0;
  const difference = total - target;
  const label = !target
    ? "Target unavailable"
    : Math.abs(difference) < 1
      ? "On target"
      : `${kcal(Math.abs(difference))} ${difference > 0 ? "above" : "below"} target`;
  const progress = target ? Math.min(total / target, 1) : 0;
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{fmtDate(`${day.date}T12:00:00`)}</Text>
        <Text style={styles.muted}>
          {day.mealCount} {day.mealCount === 1 ? "meal" : "meals"}
        </Text>
      </View>
      <Text style={styles.calorieTotal}>
        {kcal(total)}{" "}
        <Text style={styles.muted}>/ {target ? kcal(target) : "—"}</Text>
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export default function HistoryScreen() {
  const [tab, setTab] = useState("Workouts");
  const [history, setHistory] = useState({
    workouts: [],
    meals: [],
    caloriesDays: [],
  });
  const [expanded, setExpanded] = useState({});
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    try {
      setError("");
      const result = await api.getHistory();
      setHistory({
        workouts: result.workouts || [],
        meals: result.meals || [],
        caloriesDays: result.caloriesDays || [],
      });
    } catch (err) {
      setError(err.message || "Could not load history.");
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };
  const toggle = (id) =>
    setExpanded((previous) => ({ ...previous, [id]: !previous[id] }));
  const entries =
    tab === "Workouts"
      ? history.workouts
      : tab === "Meals"
        ? history.meals
        : history.caloriesDays;
  return (
    <GradientBackground>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <Text style={styles.title}>Your history</Text>
        <Text style={styles.subtitle}>
          Your workouts, meals and daily calorie totals.
        </Text>
        <View style={styles.tabs}>
          {TABS.map((name) => (
            <TouchableOpacity
              key={name}
              onPress={() => setTab(name)}
              style={[styles.tab, tab === name && styles.activeTab]}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === name }}
            >
              <Text
                style={[styles.tabText, tab === name && styles.activeTabText]}
              >
                {name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
        {tab === "Calories" && (
          <Text style={styles.note}>
            Previous days with logged meals · compared with your current calorie
            target
          </Text>
        )}
        {!entries.length ? (
          <Text style={styles.empty}>
            {tab === "Workouts"
              ? "No workouts logged yet."
              : tab === "Meals"
                ? "No meals logged yet."
                : "No previous-day meal records yet."}
          </Text>
        ) : (
          entries.map((item, index) =>
            tab === "Workouts" ? (
              <WorkoutCard
                key={item._id || index}
                workout={item}
                expanded={!!expanded[`w-${item._id || index}`]}
                onToggle={() => toggle(`w-${item._id || index}`)}
              />
            ) : tab === "Meals" ? (
              <MealCard
                key={item._id || index}
                meal={item}
                expanded={!!expanded[`m-${item._id || index}`]}
                onToggle={() => toggle(`m-${item._id || index}`)}
              />
            ) : (
              <CaloriesCard key={item.date} day={item} />
            ),
          )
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
  content: { padding: 20, paddingBottom: 42, gap: 12 },
  title: { fontSize: 27, fontWeight: "800", color: Colors.textPrimary },
  subtitle: { color: Colors.textSecondary, fontSize: 13, marginBottom: 5 },
  tabs: {
    flexDirection: "row",
    backgroundColor: Colors.primarySoft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 4,
    gap: 4,
  },
  activeTab: {
    backgroundColor: Colors.secondary,
  },
  activeTabText: {
    color: "#FFFFFF",
  },
  tab: { flex: 1, alignItems: "center", paddingVertical: 11, borderRadius: 11 },
  activeTab: { backgroundColor: "#fff" },
  tabText: { fontSize: 12, fontWeight: "700", color: Colors.textSecondary },
  activeTabText: { color: Colors.primary },
  card: {
    backgroundColor: Colors.card,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  grow: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: "800", color: Colors.textPrimary },
  muted: { color: Colors.textSecondary, fontSize: 12, marginTop: 3 },
  preview: { color: Colors.textPrimary, fontSize: 13, marginTop: 7 },
  metrics: {
    flexDirection: "row",
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingVertical: 12,
  },
  metric: { flex: 1, alignItems: "center", gap: 4 },
  metricValue: { color: Colors.textPrimary, fontWeight: "800", fontSize: 15 },
  metricLabel: { color: Colors.textSecondary, fontSize: 10 },
  expandHint: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },
  expanded: {
    borderTopWidth: 1,
    borderTopColor: Colors.border || "#EEE",
    paddingTop: 10,
    gap: 9,
  },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 4,
  },
  exerciseNumber: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.primary,
    width: 17,
  },
  itemName: { fontSize: 13, fontWeight: "700", color: Colors.textPrimary },
  mealRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  calorieTotal: { color: Colors.textPrimary, fontSize: 18, fontWeight: "800" },
  track: {
    height: 8,
    backgroundColor: Colors.primarySoft,
    borderRadius: 10,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: Colors.primaryBright,
    borderRadius: 10,
  },
  note: { color: Colors.textSecondary, fontSize: 12 },
  empty: {
    color: Colors.textSecondary,
    paddingVertical: 22,
    textAlign: "center",
  },
  error: { color: "#B22" },
});
