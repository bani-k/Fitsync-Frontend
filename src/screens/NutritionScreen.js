import React, { useEffect, useMemo, useState } from 'react';
import GradientBackground from "../components/GradientBackground";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { api } from '../services/api';
import { Colors } from '../theme/colors';
const fmt = n => n == null ? 'N/A' : Number(n).toFixed(1);
export default function NutritionScreen() {
  const [foods,setFoods]=useState([]),[query,setQuery]=useState(''),[category,setCategory]=useState('All');
  const [selected,setSelected]=useState(null),[mode,setMode]=useState('serving'),[servingId,setServingId]=useState('');
  const [quantity,setQuantity]=useState('1'),[grams,setGrams]=useState('100');
  const [calculated,setCalculated]=useState(null),[mealItems,setMealItems]=useState([]);
  const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState('');
  const [macroReview,setMacroReview]=useState(null);
  useEffect(()=>{api.getFoods().then(data=>setFoods(Array.isArray(data)?data:[])).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
  useEffect(()=>{api.request('/nutrition/macro-review').then(setMacroReview).catch(()=>setMacroReview(null));},[]);
  const categories=useMemo(()=>['All',...new Set(foods.map(f=>f.category||'Other'))].sort((a,b)=>a==='All'?-1:b==='All'?1:a.localeCompare(b)),[foods]);
  const results=useMemo(()=>{const q=query.trim().toLowerCase();return foods.filter(f=>(category==='All'||(f.category||'Other')===category)&&(!q||f.name.toLowerCase().includes(q)));},[foods,query,category]);
  const chooseFood=f=>{setSelected(f);setServingId(f.servings?.[0]?.id||'');setMode(f.servings?.length?'serving':'grams');setGrams('100');setQuantity('1');setCalculated(null);setError('');};
  const requestFor=(f=selected)=>({foodId:f.foodCode,...(mode==='serving'&&servingId?{servingId,quantity:Number(quantity)}:{grams:Number(grams)})});
  const calculate=async()=>{if(!selected)return;try{setError('');setCalculated(await api.calculateFood(requestFor()));}catch(e){setError(e.message);}};
  const addItem=()=>{if(!calculated)return;setMealItems(v=>[...v,calculated]);setCalculated(null);};
  const totals=useMemo(()=>['calories','protein','carbs','fat'].reduce((o,k)=>{o[k]=mealItems.some(x=>x[k]==null)?null:mealItems.reduce((s,x)=>s+Number(x[k]),0);return o;},{}),[mealItems]);
  const save=async()=>{if(!mealItems.length)return;try{setSaving(true);setError('');await api.saveMeal({items:mealItems});setMealItems([]);Alert.alert('Saved','Meal added to today’s nutrition.');}catch(e){setError(e.message);}finally{setSaving(false);}};
  if (loading)
    return (
      <GradientBackground>
        <View style={s.center}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      </GradientBackground>
    );
  return (
    <GradientBackground>
      <ScrollView
        style={s.container}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={s.title}>Nutrition</Text>
        <Text style={s.muted}>
          Search Indian foods and log by serving or weight.
        </Text>
        {!!error && <Text style={s.error}>{error}</Text>}
        <View style={s.card}>
          <Text style={s.heading}>Meal in progress ({mealItems.length})</Text>
          {mealItems.map((x, i) => (
            <View key={i} style={s.mealRow}>
              <Text style={[s.foodName, { flex: 1 }]}>
                {x.foodName} (
                {x.servingLabel
                  ? `${x.quantity} × ${x.servingLabel}`
                  : `${x.grams} g`}
                )
              </Text>
              <Text>{fmt(x.calories)} kcal</Text>
              <TouchableOpacity
                onPress={() => setMealItems((v) => v.filter((_, j) => j !== i))}
              >
                <Text style={s.remove}>Remove</Text>
              </TouchableOpacity>
            </View>
          ))}
          <Text style={s.heading}>Total: {fmt(totals.calories)} kcal</Text>
          <Text style={s.muted}>
            Protein {fmt(totals.protein)} g · Carbs {fmt(totals.carbs)} g · Fat{" "}
            {fmt(totals.fat)} g
          </Text>
          <TouchableOpacity
            disabled={!mealItems.length || saving}
            style={[s.button, (!mealItems.length || saving) && s.disabled]}
            onPress={save}
          >
            <Text style={s.buttonText}>
              {saving ? "Saving..." : "Save meal to today"}
            </Text>
          </TouchableOpacity>
        </View>
        {macroReview?.configured && (
          <View style={s.card}>
            <Text style={s.heading}>Your daily macro targets</Text>
            <Text style={s.muted}>
              Based on your weight, activity level, goal and calorie target
            </Text>
            {["protein", "carbs", "fat"].map((k) => (
              <View key={k} style={s.macroLine}>
                <Text style={s.foodName}>
                  {k === "protein"
                    ? "Protein"
                    : k === "carbs"
                      ? "Carbs"
                      : "Fat"}
                </Text>
                <Text style={s.muted}>
                  {macroReview.targets.grams[k]} g ·{" "}
                  {macroReview.targets.percentages[k]}%
                </Text>
              </View>
            ))}
            <Text style={s.heading}>Yesterday's food balance</Text>
            <Text style={s.muted}>{macroReview.yesterday.message}</Text>
            {macroReview.yesterday.actualPercentages && (
              <Text style={s.muted}>
                Yesterday: Protein{" "}
                {macroReview.yesterday.actualPercentages.protein}% · Carbs{" "}
                {macroReview.yesterday.actualPercentages.carbs}% · Fat{" "}
                {macroReview.yesterday.actualPercentages.fat}%
              </Text>
            )}
            <Text style={s.muted}>
              Advice appears when a macro's calorie share differs by more than 7
              percentage points from your target.
            </Text>
          </View>
        )}
        {macroReview && !macroReview.configured && (
          <View style={s.card}>
            <Text style={s.muted}>{macroReview.message}</Text>
          </View>
        )}
        {selected && (
          <View style={s.card}>
            <Text style={s.heading}>{selected.name}</Text>
            <Text style={s.muted}>
              Select a portion · nutrition from ANUVAAD INDB
            </Text>
            <View style={s.chips}>
              <TouchableOpacity
                onPress={() => {
                  setMode("serving");
                  setCalculated(null);
                }}
                disabled={!selected.servings?.length}
                style={[
                  s.chip,
                  mode === "serving" && s.active,
                  !selected.servings?.length && s.disabled,
                ]}
              >
                <Text style={[s.chipText, mode === "serving" && s.activeText]}>
                  Servings
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setMode("grams");
                  setCalculated(null);
                }}
                style={[s.chip, mode === "grams" && s.active]}
              >
                <Text style={[s.chipText, mode === "grams" && s.activeText]}>
                  Grams
                </Text>
              </TouchableOpacity>
            </View>
            {mode === "serving" && selected.servings?.length ? (
              <>
                <Text style={s.label}>Serving size</Text>
                <View style={s.chips}>
                  {selected.servings.map((opt) => (
                    <TouchableOpacity
                      key={opt.id}
                      style={[s.chip, servingId === opt.id && s.active]}
                      onPress={() => {
                        setServingId(opt.id);
                        setCalculated(null);
                      }}
                    >
                      <Text
                        style={[
                          s.chipText,
                          servingId === opt.id && s.activeText,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={s.label}>Number of servings (e.g. 0.5, 1, 2)</Text>
                <TextInput
                  style={s.input}
                  value={quantity}
                  keyboardType="decimal-pad"
                  onChangeText={(v) => {
                    setQuantity(v);
                    setCalculated(null);
                  }}
                />
              </>
            ) : (
              <>
                <Text style={s.label}>Weight in grams</Text>
                <TextInput
                  style={s.input}
                  value={grams}
                  keyboardType="decimal-pad"
                  onChangeText={(v) => {
                    setGrams(v);
                    setCalculated(null);
                  }}
                />
                <Text style={s.muted}>
                  This food has no verified household serving conversion in the
                  source dataset.
                </Text>
              </>
            )}
            <TouchableOpacity style={s.button} onPress={calculate}>
              <Text style={s.buttonText}>Calculate nutrition</Text>
            </TouchableOpacity>
            {calculated && (
              <View style={s.result}>
                <Text style={s.heading}>{fmt(calculated.calories)} kcal</Text>
                <Text style={s.muted}>
                  Protein {fmt(calculated.protein)} g · Carbs{" "}
                  {fmt(calculated.carbs)} g · Fat {fmt(calculated.fat)} g
                </Text>
                <Text style={s.muted}>
                  {calculated.servingLabel
                    ? `${calculated.quantity} × ${calculated.servingLabel}`
                    : `${calculated.grams} g`}
                </Text>
                <TouchableOpacity style={s.button} onPress={addItem}>
                  <Text style={s.buttonText}>Add to meal</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        <Text style={s.heading}>Find another food</Text>
        <TextInput
          style={s.input}
          placeholder="Search foods by name..."
          value={query}
          onChangeText={setQuery}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chips}
        >
          {categories.map((c) => (
            <TouchableOpacity
              key={c}
              style={[s.chip, category === c && s.active]}
              onPress={() => setCategory(c)}
            >
              <Text style={[s.chipText, category === c && s.activeText]}>
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <Text style={s.muted}>
          {results.length} matching foods · showing first 60
        </Text>
        <View style={s.list}>
          {results.slice(0, 60).map((f) => (
            <TouchableOpacity
              key={f.foodCode}
              style={[
                s.food,
                selected?.foodCode === f.foodCode && s.foodSelected,
              ]}
              onPress={() => chooseFood(f)}
            >
              <Text style={s.foodName}>{f.name}</Text>
              <Text style={s.muted}>{f.category || "Other"}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </GradientBackground>
  );
}
const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  content: {
    padding: 18,
    paddingBottom: 40,
    gap: 12,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 27,
    fontWeight: "800",
    color: Colors.textPrimary,
  },
  heading: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.textPrimary,
  },
  muted: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  error: {
    color: "#B22",
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 11,
    padding: 12,
    color: Colors.textPrimary,
    backgroundColor: Colors.card,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    alignItems: "center",
  },
  chip: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: Colors.card,
  },
  chipText: {
    color: Colors.textPrimary,
    fontSize: 12,
  },
  active: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  activeText: {
    color: "#FFFFFF",
  },
  disabled: {
    opacity: 0.45,
  },
  list: {
    gap: 7,
  },
  food: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 3,
  },
  foodSelected: {
    borderColor: Colors.secondary,
    borderWidth: 2,
  },
  foodName: {
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  card: {
    backgroundColor: Colors.card,
    padding: 15,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 11,
  },
  label: {
    fontWeight: "700",
    fontSize: 13,
    color: Colors.textPrimary,
  },
  button: {
    backgroundColor: Colors.primary,
    padding: 14,
    borderRadius: 11,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  result: {
    borderTopWidth: 1,
    borderColor: Colors.border,
    paddingTop: 12,
    gap: 8,
  },
  macroLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  mealRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 7,
  },
  remove: {
    color: "#B22",
    fontSize: 12,
  },
});