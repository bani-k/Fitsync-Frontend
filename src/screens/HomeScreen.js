import React, { useCallback, useContext, useState } from "react";
import GradientBackground from "../components/GradientBackground";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import Svg, { Circle } from "react-native-svg";

import { Colors } from "../theme/colors";
import { AuthContext } from "../context/AuthContext";
import CheckinPrompts from "../components/CheckinPrompts";
import { api } from "../services/api";

const MOTIVATIONS = [
  "Small steps every day lead to big changes.",
  "You don't have to be perfect. You just have to keep going.",
  "Progress is progress, no matter how small.",
  "Your only competition is who you were yesterday.",
  "Consistency beats intensity when intensity isn't sustainable.",
  "Take care of your body. It's the only place you have to live.",
  "A little effort today is an investment in tomorrow.",
  "Rest, recover, and return stronger.",
  "Every healthy choice is a step in the right direction.",
  "You are building habits, not chasing one perfect day.",
];

export default function HomeScreen({ navigation }) {
  const { user } = useContext(AuthContext);

  const [yesterday, setYesterday] = useState(null);
  const [summary, setSummary] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [motivationIndex, setMotivationIndex] = useState(0);

  const load = useCallback(async () => {
    setError("");

    const [summaryResult, workoutResult, yesterdayResult] =
      await Promise.allSettled([
        api.getToday(),
        api.getWorkout(30),
        api.getYesterdayNutrition(),
      ]);

    if (summaryResult.status === "fulfilled") {
      setSummary(summaryResult.value);
    } else {
      setError(summaryResult.reason?.message || "Could not load dashboard.");
    }

    setYesterday(
      yesterdayResult.status === "fulfilled" ? yesterdayResult.value : null,
    );

    if (workoutResult.status === "fulfilled") {
      setRecommendation(workoutResult.value);
    } else {
      setRecommendation(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      setMotivationIndex((previous) => (previous + 1) % MOTIVATIONS.length);
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const totals = summary?.totals || {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  };

  const targets = {
    ...(user || {}),
    ...(summary?.user || {}),
  };

  const calorieTarget = Math.max(1, Number(targets.targetCalories) || 2530);

  const caloriesConsumed = Math.max(0, Number(totals.calories) || 0);

  const calorieProgress = Math.min(caloriesConsumed / calorieTarget, 1);

  const ringRadius = 45;
  const ringCircumference = 2 * Math.PI * ringRadius;

  const hour = new Date().getHours();

  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const isWorkoutBlocked = recommendation?.blocked === true;

  const getWorkoutStatus = () => {
    if (!recommendation) {
      return {
        title: "Workout plan",
        subtitle: "Open your workout plan to check your recommendations.",
        link: "View plan ›",
        color: Colors.primary,
      };
    }

    if (recommendation.blockReason === "completed_today") {
      return {
        title: "Workout completed for today",
        subtitle: "Great work! Come back tomorrow for your next session.",
        link: "View workout status ›",
        color: Colors.primary,
      };
    }

    if (recommendation.blockReason === "post_meal") {
      return {
        title: "Recovery time",
        subtitle: `Allow your body to digest. You can work out in ${recommendation.waitMinutesRemaining} minutes.`,
        link: "View details ›",
        color: Colors.secondary,
      };
    }

    if (recommendation.blockReason === "recent_workout") {
      const minutes = recommendation.waitMinutesRemaining || 0;
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;

      const waitText =
        hours > 0
          ? `${hours}h ${remainingMinutes}m`
          : `${remainingMinutes} minutes`;

      return {
        title: "Recovery time",
        subtitle: `You've recently worked out. Rest for another ${waitText}.`,
        link: "View details ›",
        color: Colors.secondary,
      };
    }

    if (recommendation.blockReason === "no_suitable_exercises") {
      return {
        title: "Recovery recommended",
        subtitle:
          "No suitable exercises are available based on your current recovery information.",
        link: "View details ›",
        color: Colors.secondary,
      };
    }

    if (isWorkoutBlocked) {
      return {
        title: "Recovery recommended",
        subtitle:
          recommendation.message ||
          "Take some time to recover before exercising.",
        link: "View details ›",
        color: Colors.secondary,
      };
    }

    return {
      title: "Workout ready",
      subtitle: "Your personalized workout is ready for your activity level.",
      link: "View plan ›",
      color: Colors.primary,
    };
  };

  const workoutStatus = getWorkoutStatus();

  return (
    <GradientBackground>
      <View style={styles.container}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
        >
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greeting}>
                {greeting}, {user?.name?.split(" ")[0] || "there"}
              </Text>

              <Text style={styles.subGreeting}>A little progress adds up.</Text>
            </View>
          </View>

          {!!error && <Text style={styles.error}>{error}</Text>}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Nutrition today</Text>

            <View style={styles.macroRow}>
              <View style={styles.calorieRing}>
                <Svg width={106} height={106} style={styles.ringSvg}>
                  <Circle
                    cx={53}
                    cy={53}
                    r={ringRadius}
                    stroke={Colors.primarySoft}
                    strokeWidth={8}
                    fill="none"
                  />

                  <Circle
                    cx={53}
                    cy={53}
                    r={ringRadius}
                    stroke={Colors.primaryBright}
                    strokeWidth={8}
                    fill="none"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringCircumference * (1 - calorieProgress)}
                    strokeLinecap="round"
                    rotation="-90"
                    origin="53, 53"
                  />
                </Svg>

                <View style={styles.calorieTextContainer}>
                  <Text style={styles.calorieValue}>
                    {Math.round(caloriesConsumed)}
                  </Text>

                  <Text style={styles.calorieTarget}>
                    of {calorieTarget} kcal
                  </Text>
                </View>
              </View>

              <View style={styles.macroBars}>
                {[
                  ["Protein", totals.protein, targets.targetProtein || 91],
                  ["Carbs", totals.carbs, targets.targetCarbs || 285],
                  ["Fat", totals.fat, targets.targetFat || 70],
                ].map(([label, value, target]) => (
                  <View key={label} style={styles.macroItem}>
                    <Text style={styles.macroLabel}>{label}</Text>

                    <Text style={styles.macroAmount}>
                      {Math.round(Number(value) || 0)} / {target}g
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <TouchableOpacity onPress={() => navigation.navigate("Nutrition")}>
              <Text style={styles.logMoreText}>
                {summary?.mealCount || 0} meals logged · Log food ›
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.tilesRow}>
            <View style={styles.tile}>
              <Text style={styles.tileTitle}>Your workout</Text>

              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: isWorkoutBlocked
                      ? Colors.secondarySoft
                      : Colors.primarySoft,
                  },
                ]}
              >
                <Text
                  style={[styles.statusText, { color: workoutStatus.color }]}
                >
                  {workoutStatus.title}
                </Text>
              </View>

              <Text style={styles.tileSubtitle}>{workoutStatus.subtitle}</Text>

              <TouchableOpacity onPress={() => navigation.navigate("Workout")}>
                <Text style={styles.tileLink}>{workoutStatus.link}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.tile}>
              <Text style={styles.tileTitle}>Yesterday's nutrition</Text>

              <Text style={styles.tileSubtitle}>
                {!yesterday
                  ? "Could not load yesterday's nutrition."
                  : yesterday.mealCount === 0
                    ? "No meals logged yesterday. Keep tracking to see helpful insights."
                    : yesterday.calories > yesterday.targetCalories + 200
                      ? "You were above your calorie goal yesterday. A gentle walk or some extra movement can support your routine—no need to overdo it."
                      : yesterday.calories < yesterday.targetCalories
                        ? "You were below your calorie goal yesterday. Make time for a nourishing meal or snack to help meet your needs."
                        : "You were close to your calorie goal yesterday. Keep building consistent habits."}
              </Text>

              {yesterday?.mealCount > 0 && (
                <Text style={styles.tileLink}>
                  {Math.round(yesterday.calories)} /{" "}
                  {Math.round(yesterday.targetCalories)} kcal
                </Text>
              )}
            </View>
          </View>

          <CheckinPrompts />

          <View style={styles.challengeCard}>
            <Text style={styles.challengeTitle}>Daily Motivation</Text>

            <Text style={styles.challengeSubtitle}>
              {MOTIVATIONS[motivationIndex]}
            </Text>

            <Text style={styles.challengeMeta}>
              A reminder to keep showing up for yourself.
            </Text>
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open Wellness Companion"
            style={styles.wellnessButton}
            onPress={() => navigation.getParent()?.navigate("WellnessChat")}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.wellnessButtonTitle}>Wellness Companion</Text>

              <Text style={styles.wellnessButtonSubtitle}>
                A little support, whenever you need it
              </Text>
            </View>

            <Text style={styles.wellnessArrow}>›</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },

  scrollView: {
    flex: 1,
    backgroundColor: "transparent",
  },

  scroll: {
    padding: 20,
    paddingBottom: 32,
  },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  greeting: {
    fontSize: 23,
    fontWeight: "800",
    color: Colors.textPrimary,
  },

  subGreeting: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  card: {
    backgroundColor: Colors.card,
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.textPrimary,
    marginBottom: 14,
  },

  macroRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  calorieRing: {
    width: 106,
    height: 106,
    borderRadius: 53,
    alignItems: "center",
    justifyContent: "center",
  },

  ringSvg: {
    position: "absolute",
  },

  calorieTextContainer: {
    alignItems: "center",
    justifyContent: "center",
  },

  calorieValue: {
    fontSize: 22,
    fontWeight: "800",
    color: Colors.textPrimary,
  },

  calorieTarget: {
    fontSize: 10,
    color: Colors.textSecondary,
  },

  macroBars: {
    flex: 1,
    marginLeft: 18,
    gap: 12,
  },

  macroItem: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  macroLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },

  macroAmount: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.textPrimary,
  },

  logMoreText: {
    marginTop: 16,
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "700",
  },

  tilesRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },

  tile: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  tileTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.textPrimary,
  },

  tileSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginVertical: 6,
    minHeight: 48,
  },

  tileLink: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "700",
    marginTop: 4,
  },

  statusBadge: {
    alignSelf: "flex-start",
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginTop: 9,
    marginBottom: 4,
  },

  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },

  challengeCard: {
    backgroundColor: Colors.card,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  challengeTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.primary,
  },

  challengeSubtitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.textPrimary,
    marginTop: 7,
    lineHeight: 23,
  },

  challengeMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 8,
  },

  error: {
    color: "#B22",
    marginBottom: 10,
  },

  wellnessButton: {
    backgroundColor: Colors.secondary,
    borderRadius: 20,
    padding: 18,
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
  },

  wellnessButtonTitle: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 16,
  },

  wellnessButtonSubtitle: {
    color: "#FFF0DB",
    fontSize: 12,
    marginTop: 4,
  },

  wellnessArrow: {
    color: "#FFFFFF",
    fontSize: 30,
    marginLeft: 8,
  },
});
