import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Area } from '@/types';
import { getAreas } from '@/lib/storage';
import NewAreaModal from '@/components/NewAreaModal';

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AreasScreen() {
  const insets = useSafeAreaInsets();
  const [areas, setAreas] = useState<Area[]>([]);
  const [showNewArea, setShowNewArea] = useState(false);

  const load = useCallback(async () => {
    const data = await getAreas();
    setAreas(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Text style={styles.headerSub}>CASHBOOK</Text>
        <Text style={styles.headerTitle}>Your Areas</Text>
      </View>

      {areas.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <MaterialCommunityIcons name="bank-outline" size={44} color={Colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No areas yet</Text>
          <Text style={styles.emptyDesc}>Create your first finance area to start tracking collections and loans</Text>
        </View>
      ) : (
        <FlatList
          data={areas}
          keyExtractor={item => item.id}
          contentContainerStyle={[styles.listContent, { paddingBottom: botPad + 80 }]}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.areaCard}
              onPress={() => router.push({ pathname: '/area/[id]', params: { id: item.id } })}
              activeOpacity={0.7}
            >
              <View style={styles.areaIconBox}>
                <Ionicons name="location" size={22} color={Colors.primary} />
              </View>
              <View style={styles.areaInfo}>
                <Text style={styles.areaName}>{item.name}</Text>
                <Text style={styles.areaDate}>Since {formatDate(item.createdAt)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        />
      )}

      <View style={[styles.fab, { bottom: botPad + 20 }]}>
        <TouchableOpacity style={styles.fabBtn} onPress={() => setShowNewArea(true)} activeOpacity={0.85}>
          <Ionicons name="add" size={20} color={Colors.white} />
          <Text style={styles.fabText}>New Area</Text>
        </TouchableOpacity>
      </View>

      <NewAreaModal
        visible={showNewArea}
        onClose={() => setShowNewArea(false)}
        onCreated={() => { setShowNewArea(false); load(); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.text,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 90,
    height: 90,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  emptyDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 0,
  },
  areaCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 10,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 3,
  },
  areaIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  areaInfo: {
    flex: 1,
  },
  areaName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  areaDate: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  fab: {
    position: 'absolute',
    alignSelf: 'center',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  fabBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 50,
    gap: 6,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  fabText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
});
