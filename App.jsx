/*
 * Medicine Reminder and Health Appointment System - Frontend
 *
 * All data flows through the Fetch API. The app talks to the Express backend
 * first (http://localhost:4000 by default, override with VITE_API_URL);
 * if that server is not running, it falls back to the hosted Supabase
 * database so the dashboard still works.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  Pill,
  CalendarClock,
  Trash2,
  Plus,
  HeartPulse,
  Clock,
  Stethoscope,
  Building2,
  Activity,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Ask the Express backend for data; if it's offline, use Supabase instead.
async function fetchWithFallback(path, supabaseTable, options = {}) {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.error || `Request failed (${response.status})`);
    }
    const data = await response.json();
    return data;
  } catch (networkError) {
    // Only fall back when the Express server itself is unreachable.
    if (!(networkError instanceof TypeError) || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
      throw networkError;
    }
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${supabaseTable}?select=*`, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
    });
    if (!response.ok) {
      throw new Error(`Request failed (${response.status})`);
    }
    return await response.json();
  }
}

// Send a POST or DELETE either to Express or, when it is offline, to Supabase.
async function mutate(method, path, supabaseTable, body) {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || `Request failed (${response.status})`);
    }
    return await response.json().catch(() => ({}));
  } catch (networkError) {
    // Only fall back when the Express server itself is unreachable.
    if (!(networkError instanceof TypeError) || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
      throw networkError;
    }
    const headers = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    };
    let response;
    if (method === 'POST' && body) {
      response = await fetch(`${SUPABASE_URL}/rest/v1/${supabaseTable}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
    } else if (method === 'DELETE') {
      const id = path.split('/').pop();
      response = await fetch(`${SUPABASE_URL}/rest/v1/${supabaseTable}?id=eq.${id}`, {
        method: 'DELETE',
        headers,
      });
    } else {
      throw networkError;
    }
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.message || payload.error || `Request failed (${response.status})`);
    }
    return {};
  }
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTime(timeString) {
  const [hours, minutes] = timeString.split(':').map(Number);
  if (Number.isNaN(hours)) return timeString;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHours}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="stat-card">
      <span className={`stat-icon stat-icon-${accent}`}>
        <Icon size={22} strokeWidth={2.2} />
      </span>
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
      </div>
    </div>
  );
}

function App() {
  const [medicines, setMedicines] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  const [medicineForm, setMedicineForm] = useState({ name: '', dosage: '', reminder_time: '' });
  const [appointmentForm, setAppointmentForm] = useState({
    doctor_name: '',
    appointment_date: '',
    appointment_time: '',
    hospital: '',
  });

  const showMessage = (type, text) => {
    setMessage({ type, text });
  };

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [medicineList, appointmentList] = await Promise.all([
        fetchWithFallback('/medicines', 'medicines'),
        fetchWithFallback('/appointments', 'appointments'),
      ]);
      setMedicines(Array.isArray(medicineList) ? medicineList : []);
      setAppointments(Array.isArray(appointmentList) ? appointmentList : []);
    } catch (loadError) {
      showMessage('error', `Could not load data: ${loadError.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMedicineChange = (event) => {
    const { name, value } = event.target;
    setMedicineForm((form) => ({ ...form, [name]: value }));
  };

  const handleAppointmentChange = (event) => {
    const { name, value } = event.target;
    setAppointmentForm((form) => ({ ...form, [name]: value }));
  };

  const addMedicine = async (event) => {
    event.preventDefault();
    try {
      await mutate('POST', '/medicines', 'medicines', medicineForm);
      setMedicineForm({ name: '', dosage: '', reminder_time: '' });
      showMessage('success', 'Medicine reminder added.');
      await loadData();
    } catch (addError) {
      showMessage('error', addError.message || 'Could not add the medicine.');
    }
  };

  const deleteMedicine = async (id) => {
    try {
      await mutate('DELETE', `/medicines/${id}`, 'medicines');
      showMessage('success', 'Medicine deleted.');
      await loadData();
    } catch (deleteError) {
      showMessage('error', deleteError.message || 'Could not delete the medicine.');
    }
  };

  const addAppointment = async (event) => {
    event.preventDefault();
    try {
      await mutate('POST', '/appointments', 'appointments', appointmentForm);
      setAppointmentForm({ doctor_name: '', appointment_date: '', appointment_time: '', hospital: '' });
      showMessage('success', 'Appointment added.');
      await loadData();
    } catch (addError) {
      showMessage('error', addError.message || 'Could not add the appointment.');
    }
  };

  const deleteAppointment = async (id) => {
    try {
      await mutate('DELETE', `/appointments/${id}`, 'appointments');
      showMessage('success', 'Appointment deleted.');
      await loadData();
    } catch (deleteError) {
      showMessage('error', deleteError.message || 'Could not delete the appointment.');
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const upcomingAppointments = appointments
    .filter((appointment) => appointment.appointment_date >= today)
    .sort((a, b) =>
      a.appointment_date === b.appointment_date
        ? a.appointment_time.localeCompare(b.appointment_time)
        : a.appointment_date.localeCompare(b.appointment_date)
    );

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <span className="logo-badge">
            <HeartPulse size={24} strokeWidth={2.4} />
          </span>
          <div>
            <h1>MediCare</h1>
            <p>Medicine reminders &amp; health appointments in one place</p>
          </div>
        </div>
      </header>

      <main className="dashboard">
        <section className="stats-row">
          <StatCard icon={Pill} label="Medicines" value={medicines.length} accent="teal" />
          <StatCard icon={CalendarClock} label="Appointments" value={appointments.length} accent="blue" />
          <StatCard
            icon={Activity}
            label="Upcoming visits"
            value={upcomingAppointments.length}
            accent="green"
          />
        </section>

        {message && (
          <div className={`banner banner-${message.type}`} role="status">
            {message.type === 'success' ? (
              <CheckCircle2 size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <div className="sections">
          {/* ---------------- Medicines ---------------- */}
          <section className="panel" aria-labelledby="medicines-title">
            <div className="panel-header">
              <span className="panel-icon panel-icon-teal">
                <Pill size={18} />
              </span>
              <div>
                <h2 id="medicines-title">Medicines</h2>
                <p>Add, view and delete medicine reminders</p>
              </div>
            </div>

            <form className="entry-form" onSubmit={addMedicine}>
              <label>
                Medicine name
                <input
                  type="text"
                  name="name"
                  value={medicineForm.name}
                  onChange={handleMedicineChange}
                  placeholder="e.g. Paracetamol"
                  required
                />
              </label>
              <label>
                Dosage
                <input
                  type="text"
                  name="dosage"
                  value={medicineForm.dosage}
                  onChange={handleMedicineChange}
                  placeholder="e.g. 1 tablet"
                  required
                />
              </label>
              <label>
                Reminder time
                <input
                  type="time"
                  name="reminder_time"
                  value={medicineForm.reminder_time}
                  onChange={handleMedicineChange}
                  required
                />
              </label>
              <button type="submit" className="btn btn-primary">
                <Plus size={16} /> Add medicine
              </button>
            </form>

            {loading ? (
              <p className="empty-state">Loading medicines...</p>
            ) : medicines.length === 0 ? (
              <p className="empty-state">No medicines yet. Add your first reminder above.</p>
            ) : (
              <ul className="card-list">
                {medicines.map((medicine) => (
                  <li key={medicine.id} className="record-card">
                    <div className="record-main">
                      <strong>{medicine.name}</strong>
                      <span>{medicine.dosage}</span>
                    </div>
                    <span className="record-time">
                      <Clock size={15} /> {formatTime(medicine.reminder_time)}
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => deleteMedicine(medicine.id)}
                      aria-label={`Delete ${medicine.name}`}
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ---------------- Appointments ---------------- */}
          <section className="panel" aria-labelledby="appointments-title">
            <div className="panel-header">
              <span className="panel-icon panel-icon-blue">
                <Stethoscope size={18} />
              </span>
              <div>
                <h2 id="appointments-title">Appointments</h2>
                <p>Schedule and track doctor visits</p>
              </div>
            </div>

            <form className="entry-form" onSubmit={addAppointment}>
              <label>
                Doctor name
                <input
                  type="text"
                  name="doctor_name"
                  value={appointmentForm.doctor_name}
                  onChange={handleAppointmentChange}
                  placeholder="e.g. Dr. Sarah Ahmed"
                  required
                />
              </label>
              <label>
                Date
                <input
                  type="date"
                  name="appointment_date"
                  value={appointmentForm.appointment_date}
                  onChange={handleAppointmentChange}
                  required
                />
              </label>
              <label>
                Time
                <input
                  type="time"
                  name="appointment_time"
                  value={appointmentForm.appointment_time}
                  onChange={handleAppointmentChange}
                  required
                />
              </label>
              <label>
                Hospital / clinic
                <input
                  type="text"
                  name="hospital"
                  value={appointmentForm.hospital}
                  onChange={handleAppointmentChange}
                  placeholder="e.g. City Care Clinic"
                  required
                />
              </label>
              <button type="submit" className="btn btn-primary">
                <Plus size={16} /> Add appointment
              </button>
            </form>

            {loading ? (
              <p className="empty-state">Loading appointments...</p>
            ) : upcomingAppointments.length === 0 ? (
              <p className="empty-state">No upcoming appointments. Schedule one above.</p>
            ) : (
              <ul className="card-list">
                {upcomingAppointments.map((appointment) => (
                  <li key={appointment.id} className="record-card">
                    <div className="record-main">
                      <strong>{appointment.doctor_name}</strong>
                      <span>{appointment.hospital}</span>
                      <span className="record-when">
                        {formatDate(appointment.appointment_date)} at{' '}
                        {formatTime(appointment.appointment_time)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => deleteAppointment(appointment.id)}
                      aria-label={`Delete appointment with ${appointment.doctor_name}`}
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      <footer className="app-footer">
        <Building2 size={14} />
        <span>MediCare - stay on top of your health, every day.</span>
      </footer>
    </div>
  );
}

export default App;
