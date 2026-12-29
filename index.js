/*
 * Medicine Reminder and Health Appointment System - Backend
 * Express.js + SQLite (better-sqlite3)
 *
 * Endpoints:
 *   GET    /medicines           -> list all medicines
 *   POST   /medicines           -> add a medicine
 *   DELETE /medicines/:id       -> delete a medicine
 *   GET    /appointments        -> list all appointments
 *   POST   /appointments        -> add an appointment
 *   DELETE /appointments/:id    -> delete an appointment
 */

const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 4000;

// ---------- Middleware ----------
// CORS allows the React frontend (on another port) to call this API.
app.use(cors());
// JSON middleware lets us read req.body as a JavaScript object.
app.use(express.json());

// ---------- Database setup (SQLite) ----------
// The database file is created automatically next to this file.
const db = new Database('medcare.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS medicines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    dosage TEXT NOT NULL,
    reminder_time TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    doctor_name TEXT NOT NULL,
    appointment_date TEXT NOT NULL,
    appointment_time TEXT NOT NULL,
    hospital TEXT NOT NULL
  );
`);

// Simple helper: read a string field from the request body and trim it.
function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// ---------- Medicine endpoints ----------

// GET all medicines
app.get('/medicines', (req, res) => {
  try {
    const medicines = db.prepare('SELECT * FROM medicines ORDER BY reminder_time ASC').all();
    res.json(medicines);
  } catch (err) {
    res.status(500).json({ error: 'Could not load medicines.' });
  }
});

// POST a new medicine
app.post('/medicines', (req, res) => {
  try {
    const name = cleanText(req.body.name);
    const dosage = cleanText(req.body.dosage);
    const reminderTime = cleanText(req.body.reminder_time);

    // Basic validation so the database only gets complete records.
    if (!name || !dosage || !reminderTime) {
      return res.status(400).json({
        error: 'Medicine name, dosage and reminder time are all required.',
      });
    }

    const result = db
      .prepare('INSERT INTO medicines (name, dosage, reminder_time) VALUES (?, ?, ?)')
      .run(name, dosage, reminderTime);

    const created = db.prepare('SELECT * FROM medicines WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Could not save the medicine.' });
  }
});

// DELETE one medicine by id
app.delete('/medicines/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM medicines WHERE id = ?').run(req.params.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Medicine not found.' });
    }
    res.json({ message: 'Medicine deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Could not delete the medicine.' });
  }
});

// ---------- Appointment endpoints ----------

// GET all appointments
app.get('/appointments', (req, res) => {
  try {
    const appointments = db
      .prepare('SELECT * FROM appointments ORDER BY appointment_date ASC, appointment_time ASC')
      .all();
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: 'Could not load appointments.' });
  }
});

// POST a new appointment
app.post('/appointments', (req, res) => {
  try {
    const doctorName = cleanText(req.body.doctor_name);
    const appointmentDate = cleanText(req.body.appointment_date);
    const appointmentTime = cleanText(req.body.appointment_time);
    const hospital = cleanText(req.body.hospital);

    if (!doctorName || !appointmentDate || !appointmentTime || !hospital) {
      return res.status(400).json({
        error: 'Doctor name, date, time and hospital are all required.',
      });
    }

    const result = db
      .prepare(
        `INSERT INTO appointments (doctor_name, appointment_date, appointment_time, hospital)
         VALUES (?, ?, ?, ?)`
      )
      .run(doctorName, appointmentDate, appointmentTime, hospital);

    const created = db.prepare('SELECT * FROM appointments WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Could not save the appointment.' });
  }
});

// DELETE one appointment by id
app.delete('/appointments/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM appointments WHERE id = ?').run(req.params.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }
    res.json({ message: 'Appointment deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Could not delete the appointment.' });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
