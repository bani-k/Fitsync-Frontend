import React,{useContext,useCallback,useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet,Alert} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {AuthContext} from '../context/AuthContext';
import {api} from '../services/api';
import {Colors} from '../theme/colors';
export default function CheckinPrompts(){
 const {updateUser}=useContext(AuthContext);
 const [checkins,setCheckins]=useState(null);
 const load=useCallback(async()=>{try{setCheckins(await api.getCheckins());}catch(e){console.warn('Check-in unavailable:',e.message);}},[]);
 useFocusEffect(useCallback(()=>{load();},[load]));
 const injuryAnswer=async(item,healed)=>{try{await api.answerInjury({...item,healed});await updateUser({});await load();}catch(e){Alert.alert('Could not save',e.message);}};
 const calorieAnswer=async(continuePlan)=>{try{await api.answerCalories(continuePlan);await updateUser({});await load();}catch(e){Alert.alert('Could not save',e.message);}};
 if(!checkins)return null;
 return <View style={styles.wrap}>
  {checkins.injuryDue?.map(item=><View key={`${item.category}:${item.area}`} style={styles.card}>
    <Text style={styles.title}>Injury follow-up</Text><Text>Has your {item.area} injury healed?</Text>
    <View style={styles.actions}><TouchableOpacity onPress={()=>injuryAnswer(item,true)} style={styles.button}><Text style={styles.buttonText}>Yes</Text></TouchableOpacity><TouchableOpacity onPress={()=>injuryAnswer(item,false)} style={styles.button}><Text style={styles.buttonText}>Not yet</Text></TouchableOpacity></View>
  </View>)}
  {checkins.calorieDue&&<View style={styles.card}><Text style={styles.title}>Two-week check-in</Text><Text>{checkins.calorieMessage}</Text><Text style={styles.note}>This is a calorie-based estimate, not a measured weight change.</Text>
   <View style={styles.actions}><TouchableOpacity onPress={()=>calorieAnswer(true)} style={styles.button}><Text style={styles.buttonText}>Continue</Text></TouchableOpacity><TouchableOpacity onPress={()=>calorieAnswer(false)} style={styles.button}><Text style={styles.buttonText}>Not now</Text></TouchableOpacity></View>
  </View>}
 </View>;
}
const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
  card: {
    backgroundColor: Colors.card,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.secondary,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  button: {
    backgroundColor: Colors.primary,
    padding: 12,
    borderRadius: 10,
    minWidth: 90,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  note: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
});