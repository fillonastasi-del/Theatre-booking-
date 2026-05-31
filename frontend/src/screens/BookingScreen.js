import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getSeats, createReservation, updateReservation } from '../api/api';
import GradientButton from '../components/GradientButton';
import { colors, radius, spacing, shadow, gradients, CATEGORY_COLOR } from '../theme';

export default function BookingScreen({ route, navigation }) {
  // `editReservationId` + `preselect` are passed when modifying an existing booking.
  const { show, showtime, editReservationId = null, preselect = [] } = route.params;
  const isEditing = editReservationId != null;

  const [seats,    setSeats]    = useState([]);
  const [selected, setSelected] = useState(preselect.map(Number));
  const [loading,  setLoading]  = useState(true);
  const [booking,  setBooking]  = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEditing ? 'Change your seats' : 'Select your seats' });
  }, []);

  const loadSeats = () => {
    setLoading(true);
    getSeats(showtime.showtime_id)
      .then(({ data }) => {
        // When editing, the seats this booking already holds are flagged taken in
        // the DB — treat them as available so they can be kept or swapped out.
        const preset = new Set(preselect.map(Number));
        setSeats(data.map(s => preset.has(s.seat_id) ? { ...s, is_available: 1 } : s));
      })
      .catch(() => Alert.alert('Error', 'Could not load seats. Is the backend running?'))
      .finally(() => setLoading(false));
  };
  useEffect(loadSeats, []);

  // Group seats into rows (A, B, C…) sorted numerically (A1, A2 … A10)
  const rows = useMemo(() => {
    const map = {};
    seats.forEach(s => {
      const row = s.seat_number.match(/^[A-Za-z]+/)?.[0] || '?';
      (map[row] = map[row] || []).push(s);
    });
    Object.values(map).forEach(arr =>
      arr.sort((a, b) => parseInt(a.seat_number.replace(/\D/g, ''), 10) - parseInt(b.seat_number.replace(/\D/g, ''), 10))
    );
    return Object.keys(map).sort().map(row => ({ row, seats: map[row] }));
  }, [seats]);

  const toggleSeat = (seat) => {
    if (!seat.is_available) return;
    setSelected(prev =>
      prev.includes(seat.seat_id)
        ? prev.filter(id => id !== seat.seat_id)
        : [...prev, seat.seat_id]
    );
  };

  const selectedSeats = seats.filter(s => selected.includes(s.seat_id));
  const totalPrice = selectedSeats.reduce((sum, s) => sum + parseFloat(s.price), 0).toFixed(2);

  const handleBook = async () => {
    if (selected.length === 0) return Alert.alert('No seats selected', 'Tap the seats you want.');
    setBooking(true);
    try {
      if (isEditing) {
        await updateReservation(editReservationId, selected);
        Alert.alert('✅ Booking updated',
          `Your seats for ${show.title} are now: ${selectedSeats.map(s => s.seat_number).join(', ')}.`,
          [{ text: 'Done', onPress: () => navigation.navigate('Main', { screen: 'Profile' }) }]);
      } else {
        await createReservation(showtime.showtime_id, selected);
        Alert.alert('🎉 Booking confirmed!',
          `${selected.length} seat(s) reserved for ${show.title}.\nTotal: €${totalPrice}`,
          [{ text: 'View my tickets', onPress: () => navigation.navigate('Main', { screen: 'Profile' }) }]);
      }
    } catch (err) {
      Alert.alert(isEditing ? 'Update failed' : 'Booking failed',
        err.response?.data?.error || 'Some seats may have just been taken. Please refresh.');
      loadSeats();
      setSelected(isEditing ? preselect.map(Number) : []);
    } finally {
      setBooking(false);
    }
  };

  const renderSeat = (seat) => {
    const isSelected = selected.includes(seat.seat_id);
    const color = CATEGORY_COLOR[seat.category] || colors.standard;
    const taken = !seat.is_available;
    return (
      <TouchableOpacity
        key={seat.seat_id}
        onPress={() => toggleSeat(seat)}
        disabled={taken}
        activeOpacity={0.7}
        style={[
          styles.seat,
          { borderColor: color },
          taken && styles.seatTaken,
          isSelected && { backgroundColor: color, borderColor: color, transform: [{ scale: 1.12 }] },
        ]}
      >
        <Text style={[styles.seatNum, isSelected && styles.seatNumSelected, taken && styles.seatNumTaken]}>
          {seat.seat_number.replace(/^[A-Za-z]+/, '')}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Show header */}
      <View style={styles.header}>
        <Text style={styles.showTitle} numberOfLines={1}>{show.title}</Text>
        <Text style={styles.showWhen}>
          {new Date(showtime.start_time).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
        </Text>
        {isEditing && (
          <View style={styles.editBanner}>
            <Ionicons name="create-outline" size={14} color={colors.primary} />
            <Text style={styles.editBannerText}>  Editing existing booking — adjust your seats below</Text>
          </View>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} size="large" />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Stage */}
          <View style={styles.stageWrap}>
            <LinearGradient
              colors={gradients.stage}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.stage}
            />
            <Text style={styles.stageText}>S T A G E</Text>
          </View>

          {/* Seat grid */}
          <View style={styles.grid}>
            {rows.map(({ row, seats: rowSeats }) => (
              <View key={row} style={styles.row}>
                <Text style={styles.rowLabel}>{row}</Text>
                <View style={styles.rowSeats}>{rowSeats.map(renderSeat)}</View>
              </View>
            ))}
          </View>

          {/* Legend */}
          <View style={styles.legend}>
            <Legend color={colors.vip}      label="VIP €35" />
            <Legend color={colors.standard} label="Standard €22" />
            <Legend color={colors.balcony}  label="Balcony €15" />
            <Legend color={colors.taken}    label="Taken" solid />
          </View>
        </ScrollView>
      )}

      {/* Footer summary */}
      <View style={styles.footer}>
        <View style={{ flex: 1 }}>
          <Text style={styles.footerLabel} numberOfLines={1}>
            {selected.length} seat{selected.length !== 1 ? 's' : ''}
            {selectedSeats.length > 0 ? `  ·  ${selectedSeats.map(s => s.seat_number).join(', ')}` : ''}
          </Text>
          <Text style={styles.footerTotal}>€{totalPrice}</Text>
        </View>
        <GradientButton
          title={isEditing ? 'Save changes' : 'Confirm booking'}
          icon={isEditing ? 'save-outline' : 'checkmark-circle-outline'}
          loading={booking}
          disabled={selected.length === 0}
          onPress={handleBook}
          style={{ minWidth: 160 }}
        />
      </View>
    </View>
  );
}

function Legend({ color, label, solid }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, solid ? { backgroundColor: color } : { borderColor: color, borderWidth: 2 }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: colors.bg },
  header:      { backgroundColor: colors.bgElevated, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.cardBorder },
  showTitle:   { fontSize: 18, fontWeight: '800', color: colors.text },
  showWhen:    { fontSize: 12.5, color: colors.textMuted, marginTop: 2 },
  editBanner:  { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, backgroundColor: 'rgba(139,92,246,0.15)', borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 8 },
  editBannerText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  scroll:      { padding: spacing.lg, paddingBottom: 150, alignItems: 'center' },

  stageWrap:   { width: '100%', alignItems: 'center', marginBottom: spacing.xl },
  stage:       { width: '72%', height: 12, borderTopLeftRadius: 80, borderTopRightRadius: 80, ...shadow.glow },
  stageText:   { color: colors.textMuted, fontSize: 12, fontWeight: '700', letterSpacing: 4, marginTop: 8 },

  grid:        { alignItems: 'center' },
  row:         { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  rowLabel:    { width: 18, color: colors.textFaint, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  rowSeats:    { flexDirection: 'row' },
  seat:        { width: 27, height: 27, borderRadius: 8, borderWidth: 1.5, margin: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  seatTaken:   { backgroundColor: colors.taken, borderColor: colors.taken },
  seatNum:     { fontSize: 9, fontWeight: '700', color: colors.textMuted },
  seatNumSelected: { color: '#0B0A12' },
  seatNumTaken:    { color: 'transparent' },

  legend:      { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.lg, marginTop: spacing.xl },
  legendItem:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot:   { width: 14, height: 14, borderRadius: 5 },
  legendText:  { color: colors.textMuted, fontSize: 12 },

  footer:      { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.bgElevated, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.cardBorder },
  footerLabel: { color: colors.textMuted, fontSize: 12.5 },
  footerTotal: { color: colors.text, fontSize: 26, fontWeight: '900', marginTop: 2 },
});
