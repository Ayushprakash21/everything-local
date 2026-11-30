import React, { useEffect, useState } from 'react';
import { request, formatPaise } from '../../api/client';
import { Stethoscope, ShieldCheck, Ban } from 'lucide-react';

export const AdminHealthcareView: React.FC = () => {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

  const updateVerification = async (docId: string, verificationStatus: string) => {
    await request(`/v1/healthcare/admin/doctors/${docId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center">
          <Stethoscope className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-black text-slate-900">Healthcare Management (Indore)</h2>
          <p className="text-xs text-slate-500">
            Verify medical registrations, approve/suspend clinics, monitor appointments, and inspect audit logs.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-black text-slate-900">Doctor &amp; Clinic Verification ({doctors.length})</h3>
        {loading ? (
          <p className="text-xs text-slate-500">Loading...</p>
        ) : doctors.length === 0 ? (
          <p className="text-xs text-slate-500">No doctor onboarding applications yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {doctors.map((d) => (
              <div key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-black text-slate-900">
                    {d.fullName} ({d.specialityName}) — {d.verificationStatus}
                  </p>
                  <p className="text-slate-500">
                    {d.clinicName} • Reg: {d.registrationCouncil} {d.registrationNumber} • Fee: {formatPaise(d.consultationFeePaise)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => updateVerification(d.id, 'VERIFIED')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => updateVerification(d.id, 'SUSPENDED')}
                    className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 border border-red-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" /> Suspend
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-black text-slate-900">Recent Appointments ({appointments.length}) &amp; Audit Logs ({auditLogs.length})</h3>
        <div className="space-y-1.5 text-xs text-slate-600">
          {appointments.slice(0, 8).map((a) => (
            <div key={a.id} className="flex justify-between border-b border-slate-100 py-1.5">
              <span>
                #{a.appointmentNumber} • {a.doctorName} • {a.appointmentDate} {a.slotTime}
              </span>
              <span className="font-bold text-slate-800">{a.status} ({formatPaise(a.totalPaise)})</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
