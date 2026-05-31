import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getShowtimes } from '../api/api';
import Poster from '../components/Poster';
import { colors, radius, spacing, shadow, gradients } from '../theme';

function formatWhen(iso) {
  const d = new Date(iso);
  return {
    day:  d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }),
    time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  };
}

export default function ShowDetailScreen({ route, navigation }) {
  const { show } = route.params;
  const [showtimes, setShowtimes] = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    getShowtimes(show.show_id)
      .then(({ data }) => setShowtimes(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const renderShowtime = ({ item }) => {
    const { day, time } = formatWhen(item.start_time);
    const soldOut = item.available_seats <= 0;
    const few = !soldOut && item.available_seats <= 8;
    return (
      <TouchableOpacity
        style={[styles.slot, soldOut && styles.slotDisabled]}
        activeOpacity={0.85}
        disabled={soldOut}
        onPress={() => navigation.navigate('Booking', { show, showtime: item })}
      >
        <View style={styles.slotDateBox}>
          <Ionicons name="calendar-outline" size={16} color={colors.primary} />
          <View style={{ marginLeft: 10 }}>
            <Text style={styles.slotDay}>{day}</Text>
            <Text style={styles.slotTime}>{time}</Text>
          </View>
        </View>
        <View style={styles.slotRight}>
          <Text style={[styles.slotSeats, soldOut && { color: colors.danger }, few && { color: colors.gold }]}>
            {soldOut ? 'Sold out' : `${item.available_seats} seats left`}
          </Text>
          {!soldOut && (
            <View style={styles.slotBookRow}>
              <Text style={styles.slotBook}>Book</Text>
              <Ionicons name="chevron-forward" size={15} color={colors.primary} />
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: spacing.xxl }}>
      <StatusBar style="light" />
      <View style={styles.hero}>
        <Poster uri={show.poster_url} title={show.title} style={StyleSheet.absoluteFill} shade="full" />
        <View style={styles.heroContent}>
          <Text style={styles.title}>{show.title}</Text>
          <View style={styles.subRow}>
            <Ionicons name="location-outline" size={14} color="rgba(255,255,255,0.85)" />
            <Text style={styles.sub}> {show.theatre_name} · {show.location}</Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.chipRow}>
          <View style={styles.chip}>
            <Ionicons name="time-outline" size={14} color={colors.primary} />
            <Text style={styles.chipText}> {show.duration} min</Text>
          </View>
          <View style={styles.chip}>
            <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary} />
            <Text style={styles.chipText}> {show.age_rating}</Text>
          </View>
        </View>

        <Text style={styles.desc}>{show.description}</Text>

        <Text style={styles.sectionTitle}>Available showtimes</Text>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
        ) : showtimes.length === 0 ? (
          <Text style={styles.empty}>No showtimes available</Text>
        ) : (
          <FlatList
            scrollEnabled={false}
            data={showtimes}
            keyExtractor={i => String(i.showtime_id)}
            renderItem={renderShowtime}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: colors.bg },
  hero:         { height: 320, justifyContent: 'flex-end' },
  heroContent:  { padding: spacing.xl },
  title:        { fontSize: 32, fontWeight: '900', color: '#fff', letterSpacing: 0.3 },
  subRow:       { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  sub:          { fontSize: 13.5, color: 'rgba(255,255,255,0.85)' },
  body:         { padding: spacing.lg },
  chipRow:      { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  chip:         { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  chipText:     { color: colors.text, fontSize: 12.5, fontWeight: '600' },
  desc:         { fontSize: 14.5, lineHeight: 22, color: colors.textMuted, marginBottom: spacing.xl },
  sectionTitle: { fontSize: 19, fontWeight: '800', color: colors.text, marginBottom: spacing.md },
  slot:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: radius.md, padding: spacing.lg, marginBottom: spacing.md, ...shadow.card },
  slotDisabled: { opacity: 0.5 },
  slotDateBox:  { flexDirection: 'row', alignItems: 'center' },
  slotDay:      { fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  slotTime:     { fontSize: 22, fontWeight: '900', color: colors.text, marginTop: 2 },
  slotRight:    { alignItems: 'flex-end' },
  slotSeats:    { fontSize: 12.5, color: colors.success, fontWeight: '700' },
  slotBookRow:  { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  slotBook:     { fontSize: 14, color: colors.primary, fontWeight: '800' },
  empty:        { textAlign: 'center', marginTop: spacing.lg, color: colors.textMuted },
});
