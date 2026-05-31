import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getUserReservations, cancelReservation } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { colors, radius, spacing, shadow, gradients } from '../theme';

export default function ProfileScreen({ navigation }) {
  const { user, logout }                = useAuth();
  const [reservations, setReservations] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);

  const fetchReservations = async () => {
    try {
      const { data } = await getUserReservations();
      setReservations(data);
    } catch (_) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchReservations(); }, []));

  // Re-open the seat picker in edit mode, pre-selecting the current seats.
  const handleChange = (item) => {
    const preselect = (item.seat_ids || '').split(',').filter(Boolean).map(Number);
    navigation.navigate('Booking', {
      show:     { title: item.show_title, theatre_name: item.theatre_name, location: item.location, poster_url: item.poster_url },
      showtime: { showtime_id: item.showtime_id, start_time: item.start_time, show_id: item.show_id },
      editReservationId: item.reservation_id,
      preselect,
    });
  };

  const handleCancel = (id) => {
    Alert.alert('Cancel booking', 'Are you sure you want to cancel this reservation?', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Yes, cancel', style: 'destructive',
        onPress: async () => {
          try { await cancelReservation(id); fetchReservations(); }
          catch (err) { Alert.alert('Error', err.response?.data?.error || 'Could not cancel'); }
        },
      },
    ]);
  };

  const renderReservation = ({ item }) => {
    const isFuture   = new Date(item.start_time) > new Date();
    const cancelled  = item.status === 'cancelled';
    const when = new Date(item.start_time);
    return (
      <View style={[styles.ticket, cancelled && styles.ticketCancelled]}>
        <LinearGradient
          colors={cancelled ? [colors.cardBorder, colors.cardBorder] : gradients.brand}
          style={styles.ticketStub}
        />
        <View style={styles.ticketBody}>
          <View style={styles.ticketTop}>
            <Text style={styles.ticketTitle} numberOfLines={1}>{item.show_title}</Text>
            <View style={[styles.status, cancelled ? styles.statusCancelled : styles.statusConfirmed]}>
              <Text style={[styles.statusText, cancelled ? styles.statusTextCancelled : styles.statusTextConfirmed]}>
                {item.status}
              </Text>
            </View>
          </View>
          <View style={styles.ticketLineRow}>
            <Ionicons name="business-outline" size={13} color={colors.textMuted} />
            <Text style={styles.ticketLine}> {item.theatre_name}</Text>
          </View>
          <View style={styles.ticketLineRow}>
            <Ionicons name="calendar-outline" size={13} color={colors.textMuted} />
            <Text style={styles.ticketLine}>
              {' '}{when.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} · {when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
          {item.seats && (
            <View style={styles.ticketLineRow}>
              <Ionicons name="ticket-outline" size={13} color={colors.text} />
              <Text style={styles.ticketSeats}> Seats {item.seats}</Text>
            </View>
          )}

          {isFuture && !cancelled && (
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.changeBtn} onPress={() => handleChange(item)}>
                <Ionicons name="swap-horizontal" size={15} color={colors.primary} />
                <Text style={styles.changeBtnText}> Change seats</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancel(item.reservation_id)}>
                <Ionicons name="close" size={15} color={colors.danger} />
                <Text style={styles.cancelBtnText}> Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <LinearGradient colors={gradients.screen} style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.userCard}>
        <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() || '?'}</Text>
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Ionicons name="log-out-outline" size={16} color={colors.danger} />
          <Text style={styles.logoutText}> Logout</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>My tickets</Text>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} size="large" />
      ) : (
        <FlatList
          data={reservations}
          keyExtractor={i => String(i.reservation_id)}
          renderItem={renderReservation}
          refreshControl={
            <RefreshControl refreshing={refreshing} tintColor={colors.primary}
              onRefresh={() => { setRefreshing(true); fetchReservations(); }} />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="ticket-outline" size={52} color={colors.textFaint} />
              <Text style={styles.empty}>No bookings yet</Text>
              <Text style={styles.emptySub}>Browse shows and grab your seats — they'll appear here.</Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: spacing.xl }}
        />
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container:     { flex: 1 },
  userCard:      { backgroundColor: colors.bgElevated, padding: spacing.xl, paddingTop: spacing.xxl, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.cardBorder },
  avatar:        { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', ...shadow.glow },
  avatarText:    { color: '#fff', fontSize: 24, fontWeight: '900' },
  userName:      { color: colors.text, fontSize: 17, fontWeight: '800' },
  userEmail:     { color: colors.textMuted, fontSize: 12.5, marginTop: 2 },
  logoutBtn:     { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 8 },
  logoutText:    { color: colors.danger, fontSize: 12.5, fontWeight: '700' },
  sectionTitle:  { fontSize: 19, fontWeight: '800', color: colors.text, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },

  ticket:        { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.md, marginHorizontal: spacing.lg, marginBottom: spacing.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.cardBorder, ...shadow.card },
  ticketCancelled: { opacity: 0.55 },
  ticketStub:    { width: 6 },
  ticketBody:    { flex: 1, padding: spacing.lg },
  ticketTop:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  ticketTitle:   { fontSize: 17, fontWeight: '800', color: colors.text, flex: 1, marginRight: 8 },
  status:        { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  statusConfirmed:    { backgroundColor: 'rgba(52,211,153,0.15)' },
  statusCancelled:    { backgroundColor: 'rgba(248,113,113,0.15)' },
  statusText:         { fontSize: 10.5, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  statusTextConfirmed:{ color: colors.success },
  statusTextCancelled:{ color: colors.danger },
  ticketLineRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  ticketLine:    { fontSize: 13, color: colors.textMuted },
  ticketSeats:   { fontSize: 13, color: colors.text, fontWeight: '600' },
  actionRow:     { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  changeBtn:     { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(139,92,246,0.14)', borderRadius: radius.sm, paddingVertical: 10 },
  changeBtnText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  cancelBtn:     { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(248,113,113,0.12)', borderRadius: radius.sm, paddingVertical: 10 },
  cancelBtnText: { color: colors.danger, fontWeight: '700', fontSize: 13 },

  emptyWrap:     { alignItems: 'center', marginTop: 60, paddingHorizontal: spacing.xxl },
  empty:         { color: colors.text, fontSize: 17, fontWeight: '700', marginTop: spacing.md },
  emptySub:      { color: colors.textMuted, fontSize: 13.5, textAlign: 'center', marginTop: 6, lineHeight: 20 },
});
