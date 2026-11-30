import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeartPulse, Search, MapPin, Calendar, Clock, ShieldCheck, Video, PhoneCall, ChevronLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';

const API_BASE = 'https://everything-local-api.everything-local.workers.dev/api/v1/healthcare';

export default function HealthcareMobileScreen() {
  const router = useRouter();
  const [specialities, setSpecialities] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchSpecialities();
    fetchDoctors();
  }, []);

  const fetchSpecialities = async () => {
    try {
      const res = await fetch(`${API_BASE}/specialities`);
      const data = await res.json();
      if (data.specialities) setSpecialities(data.specialities);
    } catch (e) {
      console.log('Failed to fetch specialities', e);
    }
  };

  const fetchDoctors = async (spec = '', q = '') => {
    setLoading(true);
    try {
      let url = `${API_BASE}/doctors`;
      const params = [];
      if (spec) params.push(`speciality=${encodeURIComponent(spec)}`);
      if (q) params.push(`q=${encodeURIComponent(q)}`);
      if (params.length) url += `?${params.join('&')}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.doctors) setDoctors(data.doctors);
    } catch (e) {
      console.log('Failed to fetch doctors', e);
    } finally {
      setLoading(false);
    }
  };

  const onSelectSpeciality = (slug: string) => {
    const next = selectedSpeciality === slug ? '' : slug;
    setSelectedSpeciality(next);
    fetchDoctors(next, searchQuery);
  };

  const onSearchSubmit = () => {
    fetchDoctors(selectedSpeciality, searchQuery);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color="#0f172a" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Healthcare — Closer to Home</Text>
          <Text style={styles.headerSubtitle}>Verified Doctor Appointments in Indore</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Emergency Medical Guidance Banner */}
        <View style={styles.emergencyCard}>
          <View style={styles.emergencyRow}>
            <PhoneCall size={20} color="#b91c1c" />
            <Text style={styles.emergencyTitle}>Medical Emergency?</Text>
          </View>
          <Text style={styles.emergencyText}>
            For life-threatening emergencies, call <Text style={styles.bold}>108</Text> (Ambulance) or <Text style={styles.bold}>112</Text> (National Helpline) immediately. EveryBazaar is for planned consultations only.
          </Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Search size={18} color="#64748b" />
          <TextInput
            placeholder="Search doctor, speciality or clinic..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={onSearchSubmit}
            style={styles.searchInput}
            placeholderTextColor="#94a3b8"
          />
        </View>

        {/* Specialities Horizontal Scroll */}
        <Text style={styles.sectionHeading}>Medical Specialities</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.specScroll}>
          {specialities.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => onSelectSpeciality(item.slug)}
              style={[
                styles.specChip,
                selectedSpeciality === item.slug && styles.specChipActive,
              ]}
            >
              <Text
                style={[
                  styles.specChipText,
                  selectedSpeciality === item.slug && styles.specChipTextActive,
                ]}
              >
                {item.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Doctors Section */}
        <View style={styles.doctorsHeader}>
          <Text style={styles.sectionHeading}>Verified Doctors in Indore</Text>
          <Text style={styles.doctorCountText}>{doctors.length} available</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="small" color="#0369a1" style={{ marginTop: 24 }} />
        ) : doctors.length === 0 ? (
          <View style={styles.emptyContainer}>
            <ShieldCheck size={40} color="#94a3b8" />
            <Text style={styles.emptyTitle}>Strict Doctor Verification in Progress</Text>
            <Text style={styles.emptySub}>
              Only verified medical practitioners with validated registration numbers (MPMC / MCI) appear here. No fabricated profiles are shown.
            </Text>
          </View>
        ) : (
          doctors.map((doc) => (
            <View key={doc.id} style={styles.doctorCard}>
              <View style={styles.docHeader}>
                <View style={styles.docInfo}>
                  <View style={styles.docNameRow}>
                    <Text style={styles.docName}>{doc.fullName}</Text>
                    <ShieldCheck size={16} color="#059669" />
                  </View>
                  <Text style={styles.docQual}>{doc.qualifications} • {doc.specialityName}</Text>
                  <Text style={styles.docClinic}>📍 {doc.clinicName}, {doc.locality}</Text>
                </View>
                <View style={styles.feeBadge}>
                  <Text style={styles.feeText}>₹{doc.consultationFeePaise / 100}</Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.tagRow}>
                  {doc.supportsOnline && (
                    <View style={styles.tag}>
                      <Video size={12} color="#0369a1" />
                      <Text style={styles.tagText}>Online</Text>
                    </View>
                  )}
                  {doc.supportsPayAtClinic && (
                    <View style={styles.tag}>
                      <Text style={styles.tagText}>Pay at Clinic</Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.bookButton}
                  onPress={() => Alert.alert('Book Appointment', `Please visit the website or customer Android app to book real-time slots with ${doc.fullName}.`)}
                >
                  <Text style={styles.bookButtonText}>Book Visit</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  backButton: { marginRight: 12 },
  headerTitleContainer: { flex: 1 },
  headerTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  headerSubtitle: { fontSize: 11, color: '#64748b', fontWeight: '500' },
  scrollContent: { padding: 16 },
  emergencyCard: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  emergencyRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  emergencyTitle: { color: '#991b1b', fontWeight: '800', fontSize: 12 },
  emergencyText: { color: '#7f1d1d', fontSize: 11, lineHeight: 16 },
  bold: { fontWeight: '800' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
    height: 44,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 13, color: '#0f172a' },
  sectionHeading: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  specScroll: { gap: 8, paddingBottom: 16 },
  specChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  specChipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  specChipText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  specChipTextActive: { color: '#ffffff' },
  doctorsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 8 },
  doctorCountText: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 8,
  },
  emptyTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginTop: 12, marginBottom: 6 },
  emptySub: { fontSize: 11, color: '#64748b', textAlign: 'center', lineHeight: 16 },
  doctorCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 1,
  },
  docHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  docInfo: { flex: 1, marginRight: 12 },
  docNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  docName: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  docQual: { fontSize: 11, color: '#64748b', marginTop: 2, fontWeight: '600' },
  docClinic: { fontSize: 11, color: '#475569', marginTop: 4 },
  feeBadge: { backgroundColor: '#f0fdf4', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#bbf7d0' },
  feeText: { fontSize: 13, fontWeight: '800', color: '#15803d' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f8fafc' },
  tagRow: { flexDirection: 'row', gap: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#f0f9ff', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  tagText: { fontSize: 10, fontWeight: '700', color: '#0369a1' },
  bookButton: { backgroundColor: '#0284c7', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
  bookButtonText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
});
