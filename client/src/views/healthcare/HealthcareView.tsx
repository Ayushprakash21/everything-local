import React, { useEffect, useState, useCallback } from 'react';
import { request, formatPaise } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import {
  Stethoscope,
  Search,
  MapPin,
  Calendar,
  Clock,
  ShieldCheck,
  AlertCircle,
  Video,
  Building2,
  CheckCircle2,
  X,
  PhoneCall,
  UserCheck,
  RefreshCw,
} from 'lucide-react';

interface HealthcareViewProps {
  onOpenAuth: () => void;
  activeTab?: 'discover' | 'appointments' | 'provider';
  onTabChange?: (tab: 'discover' | 'appointments' | 'provider') => void;
}

interface Speciality {
  id: string;
  name: string;
  slug: string;
  description: string;
}

interface Doctor {
  id: string;
  fullName: string;
  profilePhotoUrl?: string | null;
  qualifications: string;
  specialityId: string;
  specialityName: string;
  specialitySlug: string;
  registrationNumber: string;
  registrationCouncil: string;
  yearsExperience?: number | null;
  clinicName: string;
  clinicAddress: string;
  locality: string;
  city: string;
  consultationFeePaise: number;
  onlineFeePaise?: number | null;
  supportsOnline: boolean;
  supportsPayAtClinic: boolean;
  languagesSpoken: string;
  appointmentPolicy: string;
  slotDurationMinutes: number;
  startTime: string;
  endTime: string;
  isFeatured: boolean;
  distanceKm?: number;
}

export const HealthcareView: React.FC<HealthcareViewProps> = ({ onOpenAuth, activeTab, onTabChange }) => {
  const { user } = useAuth();
  const { location } = useLocation();

  const [internalTab, setInternalTab] = useState<'discover' | 'appointments' | 'provider'>('discover');
  const tab = activeTab ?? internalTab;
  const setTab = (t: 'discover' | 'appointments' | 'provider') => {
    setInternalTab(t);
    onTabChange?.(t);
  };
  const [specialities, setSpecialities] = useState<Speciality[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [query, setQuery] = useState('');
  const [locality, setLocality] = useState('');
  const [consultationType, setConsultationType] = useState('');
  const [loading, setLoading] = useState(true);

  // Booking Modal State
  const [activeDoctor, setActiveDoctor] = useState<Doctor | null>(null);
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<Array<{ time: string; available: boolean }>>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [bookingType, setBookingType] = useState<'IN_CLINIC' | 'ONLINE'>('IN_CLINIC');
  const [paymentMode, setPaymentMode] = useState<'PAY_AT_CLINIC' | 'ONLINE'>('PAY_AT_CLINIC');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);
  const [bookingErr, setBookingErr] = useState<string | null>(null);
  const [bookingBusy, setBookingBusy] = useState(false);

  // My Appointments
  const [myAppointments, setMyAppointments] = useState<any[]>([]);

  // Provider Portal State
  const [providerDoc, setProviderDoc] = useState<any>(null);
  const [providerAppts, setProviderAppts] = useState<any[]>([]);
  const [onboardForm, setOnboardForm] = useState({
    fullName: '',
    qualifications: '',
    specialityId: 'ms-general-physician',
    registrationNumber: '',
    registrationCouncil: 'MPMC',
    yearsExperience: '5',
    clinicName: '',
    clinicAddress: '',
    locality: 'Vijay Nagar',
    consultationFeeRupees: '500',
    supportsOnline: false,
    supportsPayAtClinic: true,
    languagesSpoken: 'English, Hindi',
    startTime: '10:00',
    endTime: '19:00',
    slotDurationMinutes: '20',
  });

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (selectedSpeciality) params.set('speciality', selectedSpeciality);
      if (locality.trim()) params.set('locality', locality.trim());
      if (consultationType) params.set('consultationType', consultationType);
      if (location?.lat && location?.lng) {
        params.set('lat', String(location.lat));
        params.set('lng', String(location.lng));
      }
      const res = await request<{ doctors: Doctor[] }>(`/v1/healthcare/doctors?${params.toString()}`);
      setDoctors(res.doctors || []);
    } catch {
      setDoctors([]);
    } finally {
      setLoading(false);
    }
  }, [query, selectedSpeciality, locality, consultationType, location]);

  useEffect(() => {
    request<{ specialities: Speciality[] }>('/v1/healthcare/specialities')
      .then((r) => setSpecialities(r.specialities || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  const loadMyAppointments = useCallback(async () => {
    if (!user) return;
    try {
      const res = await request<{ appointments: any[] }>('/v1/healthcare/appointments/my');
      setMyAppointments(res.appointments || []);
    } catch {}
  }, [user]);

  const loadProviderPortal = useCallback(async () => {
    if (!user) return;
    try {
      const res = await request<{ doctor: any; appointments: any[] }>('/v1/healthcare/provider/me');
      setProviderDoc(res.doctor);
      setProviderAppts(res.appointments || []);
    } catch {}
  }, [user]);

  useEffect(() => {
    if (tab === 'appointments') loadMyAppointments();
    if (tab === 'provider') loadProviderPortal();
  }, [tab, loadMyAppointments, loadProviderPortal]);

  const loadSlotsForDoctor = async (docId: string, dateStr: string) => {
    try {
      const res = await request<{ slots: Array<{ time: string; available: boolean }> }>(
        `/v1/healthcare/doctors/${docId}/slots?date=${dateStr}`
      );
      setSlots(res.slots || []);
      setSelectedSlot('');
    } catch {
      setSlots([]);
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!activeDoctor || !selectedSlot) {
      setBookingErr('Please select an available time slot.');
      return;
    }
    if (!consentAccepted) {
      setBookingErr('Please accept the privacy and appointment policy consent.');
      return;
    }
    setBookingBusy(true);
    setBookingErr(null);
    try {
      const res = await request<{ appointment: any }>('/v1/healthcare/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: activeDoctor.id,
          appointmentDate: bookingDate,
          slotTime: selectedSlot,
          consultationType: bookingType,
          paymentMode,
          consentAccepted: true,
        }),
      });
      setBookingMsg(`Confirmed! Booking #${res.appointment.appointmentNumber} for ${bookingDate} at ${selectedSlot}.`);
      await loadSlotsForDoctor(activeDoctor.id, bookingDate);
      await loadMyAppointments();
    } catch (err: any) {
      setBookingErr(err?.message || 'Booking failed. Slot may have just been taken.');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleOnboardProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    await request('/v1/healthcare/provider/onboard', {
      method: 'POST',
      body: JSON.stringify({
        ...onboardForm,
        yearsExperience: Number(onboardForm.yearsExperience) || 0,
        consultationFeePaise: Math.round(Number(onboardForm.consultationFeeRupees || 500) * 100),
        slotDurationMinutes: Number(onboardForm.slotDurationMinutes) || 20,
      }),
    });
    await loadProviderPortal();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header & Emergency Guidance */}
      <div className="bg-gradient-to-r from-[#0B1F3B] via-slate-900 to-teal-950 text-white rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider bg-teal-400 text-slate-950 px-2.5 py-0.5 rounded-full">
                Indore Verified Clinics
              </span>
              <h1 className="text-xl sm:text-2xl font-black mt-1">Healthcare — Healthcare, closer to home.</h1>
              <p className="text-xs text-slate-300">
                Discover verified doctors in Indore, compare clinic information, and book appointments.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'discover', label: 'Find Doctors' },
                { id: 'appointments', label: 'My Appointments' },
                { id: 'provider', label: 'Doctor / Clinic Portal' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
                  tab === t.id ? 'bg-teal-400 text-slate-950' : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-red-950/70 border border-red-400/40 rounded-2xl px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs text-red-100">
          <PhoneCall className="w-4 h-4 text-red-300 shrink-0" />
          <span>
            <strong>Medical Emergency?</strong> EveryBazaar appointment booking is not an emergency service. Call{' '}
            <strong>108 / 112</strong> or visit the nearest hospital emergency department immediately.
          </span>
        </div>
      </div>

      {/* TAB 1: DOCTOR DISCOVERY */}
      {tab === 'discover' && (
        <div className="space-y-5">
          {/* Search & Filters */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search doctor, speciality, clinic..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <input
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="Indore locality (e.g. Vijay Nagar)"
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <select
                value={consultationType}
                onChange={(e) => setConsultationType(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="">All Consultation Types</option>
                <option value="IN_CLINIC">In-Clinic Visit</option>
                <option value="ONLINE">Online Consultation</option>
              </select>
            </div>

            {/* 16 Speciality Pills */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedSpeciality('')}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                  selectedSpeciality === '' ? 'bg-[#0B1F3B] text-white border-[#0B1F3B]' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                All Specialities
              </button>
              {specialities.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSpeciality(selectedSpeciality === s.slug ? '' : s.slug)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                    selectedSpeciality === s.slug
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400'
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          {/* Doctor Cards */}
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">Loading verified Indore doctors...</div>
          ) : doctors.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
              <p className="text-sm font-black text-slate-900">No verified doctors match your current filters in Indore.</p>
              <p className="text-xs text-slate-500">
                Only admin-verified clinics with active medical registrations are displayed here. Doctors can register via the Doctor / Clinic Portal tab.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {doctors.map((doc) => (
                <div key={doc.id} className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-black text-slate-900">{doc.fullName}</h3>
                        <span className="inline-flex items-center gap-1 text-[10px] font-black bg-teal-50 text-teal-800 px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3" /> Verified
                        </span>
                      </div>
                      <p className="text-xs font-bold text-teal-700">
                        {doc.specialityName} • {doc.qualifications}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Reg: {doc.registrationCouncil} {doc.registrationNumber}
                        {doc.yearsExperience ? ` • ${doc.yearsExperience} yrs exp` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-slate-900">{formatPaise(doc.consultationFeePaise)}</p>
                      <p className="text-[10px] text-slate-500">Clinic Fee</p>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1 bg-slate-50 rounded-2xl p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <Building2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>{doc.clinicName}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {doc.clinicAddress}, {doc.locality}, Indore
                        {doc.distanceKm !== undefined ? ` (${doc.distanceKm} km)` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {doc.startTime} – {doc.endTime} • {doc.languagesSpoken}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-1.5 text-[10px] font-bold">
                      {doc.supportsPayAtClinic && (
                        <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700">Pay at Clinic</span>
                      )}
                      {doc.supportsOnline && (
                        <span className="px-2 py-1 rounded-lg bg-teal-50 text-teal-800 inline-flex items-center gap-1">
                          <Video className="w-3 h-3" /> Online
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDoctor(doc);
                        setBookingMsg(null);
                        setBookingErr(null);
                        setConsentAccepted(false);
                        loadSlotsForDoctor(doc.id, bookingDate);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#0B1F3B] hover:bg-slate-800 text-white text-xs font-black cursor-pointer"
                    >
                      Book Appointment
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY APPOINTMENTS */}
      {tab === 'appointments' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-slate-900">My Appointments</h2>
            <button onClick={loadMyAppointments} className="text-xs font-bold text-teal-700 inline-flex items-center gap-1 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          {!user ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-slate-600">Sign in to view and manage your doctor appointments.</p>
              <button onClick={onOpenAuth} className="px-5 py-2.5 bg-[#0B1F3B] text-white text-xs font-black rounded-xl cursor-pointer">
                Sign In
              </button>
            </div>
          ) : myAppointments.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No appointments booked yet.</p>
          ) : (
            <div className="space-y-3">
              {myAppointments.map((a) => (
                <div key={a.id} className="rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900">{a.doctorName}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-900">{a.status}</span>
                      <span className="text-[10px] text-slate-500">#{a.appointmentNumber}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {a.specialityName} • {a.clinicName}, {a.locality}
                    </p>
                    <p className="text-xs font-bold text-slate-800">
                      {a.appointmentDate} at {a.slotTime} • {formatPaise(a.totalPaise)} ({a.paymentMode} • {a.paymentStatus})
                    </p>
                  </div>
                  {a.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await request(`/v1/healthcare/appointments/${a.id}/cancel`, {
                          method: 'POST',
                          body: JSON.stringify({ reason: 'Cancelled by patient' }),
                        });
                        await loadMyAppointments();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white border border-red-200 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DOCTOR / CLINIC PORTAL */}
      {tab === 'provider' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-5">
          {!user ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-slate-600">Sign in to register your clinic or manage appointments.</p>
              <button onClick={onOpenAuth} className="px-5 py-2.5 bg-[#0B1F3B] text-white text-xs font-black rounded-xl cursor-pointer">
                Sign In
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-black text-slate-900">Doctor &amp; Clinic Portal (Indore)</h2>
                  <p className="text-xs text-slate-500">
                    {providerDoc
                      ? `Status: ${providerDoc.verificationStatus} • Reg: ${providerDoc.registrationNumber}`
                      : 'Submit your verified medical credentials for EveryBazaar Admin approval.'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleOnboardProvider} className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <input
                  required
                  placeholder="Full Name (e.g. Dr. Aditi Sharma)"
                  value={onboardForm.fullName}
                  onChange={(e) => setOnboardForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
                <input
                  required
                  placeholder="Qualifications (e.g. MBBS, MD)"
                  value={onboardForm.qualifications}
                  onChange={(e) => setOnboardForm((f) => ({ ...f, qualifications: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
                <select
                  value={onboardForm.specialityId}
                  onChange={(e) => setOnboardForm((f) => ({ ...f, specialityId: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                >
                  {specialities.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Registration Number"
                  value={onboardForm.registrationNumber}
                  onChange={(e) => setOnboardForm((f) => ({ ...f, registrationNumber: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
                <input
                  required
                  placeholder="Clinic / Hospital Name"
                  value={onboardForm.clinicName}
                  onChange={(e) => setOnboardForm((f) => ({ ...f, clinicName: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
                <input
                  required
                  placeholder="Clinic Address (Indore)"
                  value={onboardForm.clinicAddress}
                  onChange={(e) => setOnboardForm((f) => ({ ...f, clinicAddress: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
                <input
                  placeholder="Locality (e.g. Vijay Nagar)"
                  value={onboardForm.locality}
                  onChange={(e) => setOnboardForm((f) => ({ ...f, locality: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
                <input
                  type="number"
                  placeholder="Fee (₹)"
                  value={onboardForm.consultationFeeRupees}
                  onChange={(e) => setOnboardForm((f) => ({ ...f, consultationFeeRupees: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-black cursor-pointer"
                >
                  {providerDoc ? 'Update Clinic Profile' : 'Submit for Verification'}
                </button>
              </form>

              {providerAppts.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-black text-slate-900">Clinic Appointments ({providerAppts.length})</h3>
                  {providerAppts.map((a) => (
                    <div key={a.id} className="rounded-xl border border-slate-200 p-3 flex items-center justify-between text-xs">
                      <span>
                        <strong>{a.patientName}</strong> • {a.appointmentDate} {a.slotTime} • {a.status}
                      </span>
                      {a.status === 'CONFIRMED' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await request(`/v1/healthcare/provider/appointments/${a.id}/status`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'COMPLETED' }),
                            });
                            await loadProviderPortal();
                          }}
                          className="px-3 py-1 rounded-lg bg-emerald-700 text-white font-bold cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* BOOKING MODAL */}
      {activeDoctor && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setActiveDoctor(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900">{activeDoctor.fullName}</h3>
                <p className="text-xs text-teal-700 font-bold">
                  {activeDoctor.specialityName} • {activeDoctor.clinicName}
                </p>
              </div>
              <button onClick={() => setActiveDoctor(null)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {bookingMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-3 rounded-2xl text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{bookingMsg}</span>
              </div>
            )}
            {bookingErr && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded-2xl text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{bookingErr}</span>
              </div>
            )}

            <form onSubmit={handleBookAppointment} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Appointment Date</label>
                <input
                  type="date"
                  value={bookingDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => {
                    setBookingDate(e.target.value);
                    loadSlotsForDoctor(activeDoctor.id, e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Available Time Slots</label>
                {slots.length === 0 ? (
                  <p className="text-xs text-amber-700">No slots available on this date.</p>
                ) : (
                  <div className="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto">
                    {slots.map((s) => (
                      <button
                        key={s.time}
                        type="button"
                        disabled={!s.available}
                        onClick={() => setSelectedSlot(s.time)}
                        className={`py-1.5 rounded-xl text-xs font-bold border ${
                          !s.available
                            ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                            : selectedSlot === s.time
                            ? 'bg-[#0B1F3B] text-white border-[#0B1F3B] cursor-pointer'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-teal-500 cursor-pointer'
                        }`}
                      >
                        {s.time}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={bookingType}
                  onChange={(e) => setBookingType(e.target.value as any)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
                >
                  <option value="IN_CLINIC">In-Clinic Visit</option>
                  {activeDoctor.supportsOnline && <option value="ONLINE">Online Consultation</option>}
                </select>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as any)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
                >
                  {activeDoctor.supportsPayAtClinic && <option value="PAY_AT_CLINIC">Pay at Clinic</option>}
                  <option value="ONLINE">Pay Online</option>
                </select>
              </div>

              <p className="text-[11px] text-slate-500">{activeDoctor.appointmentPolicy}</p>

              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I consent to sharing my booking contact details with {activeDoctor.clinicName} for this appointment.
                </span>
              </label>

              <button
                type="submit"
                disabled={bookingBusy || !selectedSlot}
                className="w-full py-3 rounded-2xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-black cursor-pointer"
              >
                {bookingBusy ? 'Confirming Slot...' : `Confirm Appointment (${formatPaise(activeDoctor.consultationFeePaise)})`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
