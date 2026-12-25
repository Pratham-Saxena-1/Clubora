import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LatticeLoader from '../components/LatticeLoader';
import StudentOverview from '../components/StudentOverview';
import api from '../api/axios';

function StudentActivity({ student }) {
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [removing, setRemoving] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const list = async path => {
      const response = await api.get(path, { signal });
      return Array.isArray(response.data) ? response.data : null;
    };

    Promise.allSettled([
      list('/events/registrations/student/me'),
      list(`/applications/student/${student.id}`),
      list('/certificates/student/me')
    ]).then(([events, applications, certificates]) => {
      if (!signal.aborted) {
        setData({
          registrations: events.value ?? null,
          applications: applications.value ?? null,
          certificates: certificates.value ?? null
        });
      }
    });
    return () => controller.abort();
  }, [student.id, attempt]);

  async function removeCertificate(cert) {
    if (removing || !window.confirm(`Remove “${cert.title}” from your earned certificates? This cannot be undone.`)) return;
    setRemoving(cert.id);
    try {
      await api.delete(`/certificates/student/${cert.id}`);
      setData(current => ({
        ...current,
        registrations: current.registrations?.map(reg => {
          const matches = reg._id === cert.id || (cert.eventId && reg.eventId?._id === cert.eventId);
          return matches ? { ...reg, certificate: null } : reg;
        }) ?? null,
        certificates: current.certificates?.filter(item => item._id !== cert.id) ?? null
      }));
      addToast('Certificate removed', 'success');
    } catch (error) {
      addToast(error.response?.data?.error?.message || 'Failed to remove certificate', 'error');
    } finally {
      setRemoving(null);
    }
  }

  if (!data) {
    return (
      <div className="student-overview__loading">
        <LatticeLoader label="Loading dashboard" showTimer={false} />
      </div>
    );
  }

  return (
    <StudentOverview
      name={student.name}
      {...data}
      removing={removing}
      onRemove={removeCertificate}
      onRetry={() => {
        setData(null);
        setAttempt(value => value + 1);
      }}
    />
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  return user?.id ? <StudentActivity key={user.id} student={user} /> : null;
}
