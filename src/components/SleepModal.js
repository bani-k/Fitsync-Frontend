import React, { useState } from 'react';
import { Modal, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { api } from '../services/api';
import { Colors } from '../theme/colors';
const QUALITIES = ['Poor', 'Fair', 'Good', 'Excellent'];
export default function SleepModal({ visible, onClose, onSleepSaved }) {
  const [hours, setHours] = useState('8'); const [minutes, setMinutes] = useState('0'); const [quality, setQuality] = useState('Good'); const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  const save = async () => {
    const h = Number(hours); const m = Number(minutes);
    if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 24 || m < 0 || m > 59 || h * 60 + m < 1 || h * 60 + m > 1440) { setError('Enter a valid sleep duration.'); return; }
    try { setSaving(true); const result = await api.saveSleep({ totalMinutes: h * 60 + m, quality }); onSleepSaved?.(result); setError(''); onClose(); }
    catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}><View style={styles.overlay}><View style={styles.card}>
    <Text style={styles.title}>Log last night's sleep</Text><Text style={styles.label}>Hours</Text><TextInput style={styles.input} keyboardType="number-pad" value={hours} onChangeText={setHours} placeholder="Hours" /><Text style={styles.label}>Additional minutes</Text><TextInput style={styles.input} keyboardType="number-pad" value={minutes} onChangeText={setMinutes} placeholder="Minutes" />
    <Text style={styles.label}>How did you sleep?</Text><View style={styles.qualityRow}>{QUALITIES.map(item => <TouchableOpacity key={item} onPress={() => setQuality(item)} style={[styles.quality, quality === item && styles.qualitySelected]}><Text style={[styles.qualityText, quality === item && styles.qualityTextSelected]}>{item}</Text></TouchableOpacity>)}</View>
    {!!error && <Text style={styles.error}>{error}</Text>}<TouchableOpacity style={styles.button} onPress={save} disabled={saving}><Text style={styles.buttonText}>{saving ? 'Saving…' : 'Save sleep'}</Text></TouchableOpacity><TouchableOpacity onPress={onClose}><Text style={styles.cancel}>Cancel</Text></TouchableOpacity>
  </View></View></Modal>;
}
const styles = StyleSheet.create({ overlay: { flex: 1, backgroundColor: '#0007', justifyContent: 'center', padding: 24 }, card: { backgroundColor: '#fff', padding: 22, borderRadius: 20, gap: 9 }, title: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary, marginBottom: 5 }, label: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary }, input: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, padding: 12 }, qualityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, quality: { borderWidth: 1, borderColor: Colors.border, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 10 }, qualitySelected: { backgroundColor: Colors.primary, borderColor: Colors.primary }, qualityText: { color: Colors.textPrimary, fontSize: 12 }, qualityTextSelected: { color: '#fff' }, button: { backgroundColor: Colors.primary, padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 5 }, buttonText: { color: '#fff', fontWeight: '700' }, cancel: { textAlign: 'center', color: Colors.textSecondary, padding: 5 }, error: { color: '#C33' } });
