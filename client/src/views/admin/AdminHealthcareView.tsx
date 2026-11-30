import React, { useEffect, useState } from 'react';
import { request, formatPaise, API_BASE_URL } from '../../api/client';
import {
  Stethoscope,
  ShieldCheck,
  Ban,
  Clock,
  XCircle,
  FileText,
  CheckSquare,
  Search,
  ExternalLink,
} from 'lucide-react';

type FilterTab = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' | 'ALL';

export const AdminHealthcareView: React.FC = () => {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<FilterTab>('PENDING');
  const [search, setSearch] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [checklist, setChecklist] = useState({
    registrationVerified: false,
    degreeVerified: false,
    clinicAddressVerified: false,
    identityVerified: false,
  });
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await request<{ doctors: any[]; appointments: any[]; auditLogs: any[] }>('/v1/healthcare/admin/overview');
      setDoctors(res.doctors || []);
      setAppointments(res.appointments || []);
      setAuditLogs(res.auditLogs || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openReview = (doc: any) => {
    setSelectedDoc(doc);
    setRejectionReason(doc.rejectionReason || '');
    try {
      const parsed = JSON.parse(doc.verificationChecklistJson || '{}');
      setChecklist({
        registrationVerified: Boolean(parsed.registrationVerified),
        degreeVerified: Boolean(parsed.degreeVerified),
        clinicAddressVerified: Boolean(parsed.clinicAddressVerified),
        identityVerified: Boolean(parsed.identityVerified),
      });
    } catch {
      setChecklist({
        registrationVerified: false,
        degreeVerified: false,
        clinicAddressVerified: false,
        identityVerified: false,
      });
    }
    setActionMsg(null);
    setActionErr(null);
  };

  const viewPrivateDocument = async (r2Key: string) => {
    const parts = r2Key.replace(/^healthcare-docs\//, '').split('/');
    if (parts.length < 2) return;
    const token = localStorage.getItem('token') || '';
    const res = await fetch(`${API_BASE_URL}/v1/healthcare/documents/${parts[0]}/${parts[1]}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      setActionErr('Could not load private document');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const updateVerification = async (docId: string, verificationStatus: string) => {
    setActionErr(null);
    setActionMsg(null);
    if (verificationStatus === 'REJECTED' && !rejectionReason.trim()) {
      setActionErr('Please provide a mandatory rejection reason.');
      return;
    }
    try {
      await request(`/v1/healthcare/admin/doctors/${docId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({
          verificationStatus,
          rejectionReason: verificationStatus === 'REJECTED' ? rejectionReason.trim() : undefined,
          verificationChecklist: checklist,
        }),
      });
      setActionMsg(`Doctor status updated to ${verificationStatus}`);
      setSelectedDoc(null);
      await load();
    } catch (e: any) {
      setActionErr(e?.message || 'Action failed');
    }
  };

  const filteredDoctors = doctors.filter((d) => {
    const st = d.verificationStatus === 'VERIFIED' ? 'APPROVED' : d.verificationStatus;
    if (filterTab === 'PENDING' && !['PENDING_VERIFICATION', 'UNDER_REVIEW', 'PENDING', 'DRAFT'].includes(st)) return false;
    if (filterTab === 'APPROVED' && st !== 'APPROVED') return false;
    if (filterTab === 'REJECTED' && st !== 'REJECTED') return false;
    if (filterTab === 'SUSPENDED' && st !== 'SUSPENDED') return false;
    if (search.trim()) {
      const hay = `${d.fullName} ${d.clinicName} ${d.registrationNumber} ${d.specialityName} ${d.locality}`.toLowerCase();
      if (!hay.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-sky-700 text-white flex items-center justify-center">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">Doctors &amp; Healthcare Verification (Indore)</h2>
            <p className="text-xs text-slate-500">
              Review medical registrations, inspect private credential documents, approve/reject/suspend clinics, and audit logs.
            </p>
          </div>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctor, reg no, clinic..."
            className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs w-64"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'PENDING', label: 'Pending Applications' },
            { id: 'APPROVED', label: 'Approved Doctors' },
            { id: 'REJECTED', label: 'Rejected' },
            { id: 'SUSPENDED', label: 'Suspended' },
            { id: 'ALL', label: 'All' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilterTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
              filterTab === t.id
                ? 'bg-sky-700 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {actionMsg && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {actionMsg}
        </div>
      )}

      {/* Doctors List */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-black text-slate-900">Applications ({filteredDoctors.length})</h3>
        {loading ? (
          <p className="text-xs text-slate-500">Loading...</p>
        ) : filteredDoctors.length === 0 ? (
          <p className="text-xs text-slate-500">No doctor applications in this category.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredDoctors.map((d) => (
              <div key={d.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="font-black text-slate-900">{d.fullName}</p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-800">
                      {d.verificationStatus}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    {d.specialityName} • {d.qualifications} • {d.clinicName} ({d.locality})
                  </p>
                  <p className="text-slate-500">
                    Reg: {d.registrationCouncil} {d.registrationNumber} • Fee: {formatPaise(d.consultationFeePaise)}
                    {d.verifiedByAdminId ? ` • Reviewed by ${d.verifiedByAdminId}` : ''}
                  </p>
                  {d.rejectionReason && (
                    <p className="text-red-700 font-semibold">Rejection Reason: {d.rejectionReason}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openReview(d)}
                    className="px-3 py-1.5 rounded-xl bg-sky-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> Review &amp; Documents
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Verification Review Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Verify Doctor Application</h3>
                <p className="text-xs text-slate-500">
                  {selectedDoc.fullName} • {selectedDoc.registrationCouncil} {selectedDoc.registrationNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-2xl">
              <div><span className="font-bold">Clinic:</span> {selectedDoc.clinicName}</div>
              <div><span className="font-bold">Locality:</span> {selectedDoc.locality}</div>
              <div><span className="font-bold">Qualifications:</span> {selectedDoc.qualifications}</div>
              <div><span className="font-bold">University:</span> {selectedDoc.university || 'N/A'}</div>
              <div><span className="font-bold">Phone:</span> {selectedDoc.phone || 'N/A'}</div>
              <div><span className="font-bold">Email:</span> {selectedDoc.email || 'N/A'}</div>
            </div>

            {/* Private Documents */}
            <div className="space-y-2">
              <p className="text-xs font-black text-slate-800">Submitted Private Credential Documents</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Registration Certificate', key: selectedDoc.registrationCertR2Key },
                  { label: 'Degree Certificate', key: selectedDoc.degreeCertR2Key },
                  { label: 'Government ID', key: selectedDoc.govtIdR2Key },
                ].map((docItem) =>
                  docItem.key ? (
                    <button
                      key={docItem.label}
                      type="button"
                      onClick={() => viewPrivateDocument(docItem.key)}
                      className="px-3 py-1.5 rounded-xl bg-sky-50 text-sky-800 border border-sky-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> View {docItem.label}
                    </button>
                  ) : (
                    <span key={docItem.label} className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-400 text-xs">
                      {docItem.label}: Not uploaded
                    </span>
                  )
                )}
              </div>
            </div>

            {/* Verification Checklist */}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <p className="text-xs font-black text-slate-800 flex items-center gap-1">
                <CheckSquare className="w-3.5 h-3.5 text-sky-700" /> Admin Verification Checklist
              </p>
              {(
                [
                  ['registrationVerified', 'Medical council registration number verified'],
                  ['degreeVerified', 'Medical degree certificate matches qualifications'],
                  ['clinicAddressVerified', 'Indore clinic address & serviceability confirmed'],
                  ['identityVerified', 'Government identity document verified'],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist[k]}
                    onChange={(e) => setChecklist({ ...checklist, [k]: e.target.checked })}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Rejection / Suspension Reason (mandatory for Reject)</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={2}
                placeholder="Explain why application is rejected or suspended..."
                className="w-full rounded-xl border border-slate-200 p-2 text-xs"
              />
            </div>

            {actionErr && <p className="text-xs font-bold text-red-700">{actionErr}</p>}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => updateVerification(selectedDoc.id, 'UNDER_REVIEW')}
                className="px-3 py-2 rounded-xl bg-amber-100 text-amber-900 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" /> Mark Under Review
              </button>
              <button
                type="button"
                onClick={() => updateVerification(selectedDoc.id, 'APPROVED')}
                className="px-3 py-2 rounded-xl bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Approve Doctor
              </button>
              <button
                type="button"
                onClick={() => updateVerification(selectedDoc.id, 'REJECTED')}
                className="px-3 py-2 rounded-xl bg-red-600 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
              <button
                type="button"
                onClick={() => updateVerification(selectedDoc.id, 'SUSPENDED')}
                className="px-3 py-2 rounded-xl bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" /> Suspend
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Appointments & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-black text-slate-900">Recent Appointments ({appointments.length})</h3>
          <div className="space-y-1.5 text-xs text-slate-600 max-h-60 overflow-y-auto">
            {appointments.map((a) => (
              <div key={a.id} className="flex justify-between border-b border-slate-100 py-1.5">
                <span>
                  #{a.appointmentNumber} • {a.doctorName} • {a.appointmentDate} {a.slotTime}
                </span>
                <span className="font-bold text-slate-800">{a.status} ({formatPaise(a.totalPaise)})</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-black text-slate-900">Healthcare Audit Trail ({auditLogs.length})</h3>
          <div className="space-y-1.5 text-xs text-slate-600 max-h-60 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="border-b border-slate-100 py-1.5">
                <p className="font-bold text-slate-800">
                  {log.action} • {log.entityType} ({log.entityId})
                </p>
                <p className="text-[11px] text-slate-500">
                  Actor: {log.actorUserId} ({log.actorRole}) • {log.details} • {log.createdAt}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
