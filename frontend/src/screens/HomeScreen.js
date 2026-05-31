import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getShows } from '../api/api';
import { useAuth } from '../context/AuthContext';
import Poster from '../components/Poster';
import { colors, radius, spacing, shadow, gradients } from '../theme';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [shows,      setShows]      = useState([]);
  const [filtered,   setFiltered]   = useState([]);
  const [search,     setSearch]     = useState('');
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchShows = async () => {
    try {
      const { data } = await getShows();
      setShows(data);
      setFiltered(data);
      setError(null);
    } catch (err) {
      setError('Could not load shows. Is the backend running?');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchShows(); }, []);

  useEffect(() => {
    const q = search.toLowerCase().trim();
    setFiltered(shows.filter(s =>
      s.title.toLowerCase().includes(q) ||
      s.theatre_name.toLowerCase().includes(q) ||
      s.location.toLowerCase().includes(q)
    ));
  }, [search, shows]);

  const firstName = (user?.name || '').split(' ')[0];

  const renderShow = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.9}
      onPress={() => navigation.navigate('ShowDetail', { show: item })}
    >
      <Poster uri={item.poster_url} title={item.title} style={styles.poster} rounded={radius.lg} />
      <View style={styles.ratingBadge}>
        <Ionicons name="star" size={10} color={colors.gold} />
        <Text style={styles.ratingText}>{item.age_rating}</Text>
      </View>
      <View style={styles.cardOverlay}>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
        <View style={styles.cardSubRow}>
          <Ionicons name="location-outline" size={13} color="rgba(255,255,255,0.85)" />
          <Text style={styles.cardSub} numberOfLines={1}> {item.theatre_name} · {item.location}</Text>
        </View>
        <View style={styles.metaRow}>
          <View style={styles.chip}>
            <Ionicons name="time-outline" size={12} color="#fff" />
            <Text style={styles.chipText}> {item.duration} min</Text>
          </View>
          <View style={styles.bookRow}>
            <Text style={styles.book}>View showtimes</Text>
            <Ionicons name="arrow-forward" size={14} color="#fff" />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <LinearGradient colors={gradients.screen} style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={16} color={colors.textMuted} />
        <TextInput
          style={styles.search}
          placeholder="Search shows, theatres or city…"
          placeholderTextColor={colors.textFaint}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 60 }} size="large" color={colors.primary} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={i => String(i.show_id)}
          renderItem={renderShow}
          refreshControl={
            <RefreshControl refreshing={refreshing} tintColor={colors.primary}
              onRefresh={() => { setRefreshing(true); fetchShows(); }} />
          }
          ListHeaderComponent={
            <View style={styles.headerWrap}>
              {firstName ? <Text style={styles.greeting}>Hi {firstName} 👋</Text> : null}
              <Text style={styles.heading}>Now showing</Text>
            </View>
          }
          ListEmptyComponent={
            <Text style={styles.empty}>{error || 'No shows match your search'}</Text>
          }
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xl }}
        />
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1 },
  searchWrap:  { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.inputBg, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.cardBorder, marginHorizontal: spacing.lg, marginTop: spacing.md, marginBottom: spacing.sm, paddingHorizontal: spacing.lg },
  search:      { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
  headerWrap:  { marginVertical: spacing.md },
  greeting:    { fontSize: 14, color: colors.textMuted, fontWeight: '600' },
  heading:     { fontSize: 26, fontWeight: '900', color: colors.text, marginTop: 2, letterSpacing: 0.3 },
  card:        { borderRadius: radius.lg, marginBottom: spacing.lg, backgroundColor: colors.card, ...shadow.card },
  poster:      { height: 220, borderRadius: radius.lg },
  ratingBadge: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(11,10,18,0.72)', borderRadius: radius.sm, paddingHorizontal: 9, paddingVertical: 4 },
  ratingText:  { color: colors.text, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  cardOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: spacing.lg },
  cardTitle:   { fontSize: 22, fontWeight: '900', color: '#fff' },
  cardSubRow:  { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  cardSub:     { fontSize: 12.5, color: 'rgba(255,255,255,0.85)', flexShrink: 1 },
  metaRow:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  chip:        { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 5 },
  chipText:    { color: '#fff', fontSize: 11.5, fontWeight: '600' },
  bookRow:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
  book:        { color: '#fff', fontWeight: '800', fontSize: 13 },
  empty:       { textAlign: 'center', marginTop: 60, color: colors.textMuted, fontSize: 15, paddingHorizontal: spacing.xl },
});
