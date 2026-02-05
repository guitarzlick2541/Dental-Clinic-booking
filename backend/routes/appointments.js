const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Helper function to generate time slots
function generateTimeSlots(startTime, endTime, duration) {
    const slots = [];
    let [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    while (startHour < endHour || (startHour === endHour && startMin < endMin)) {
        const timeStr = `${String(startHour).padStart(2, '0')}:${String(startMin).padStart(2, '0')}`;
        slots.push(timeStr);

        startMin += duration;
        if (startMin >= 60) {
            startHour += Math.floor(startMin / 60);
            startMin = startMin % 60;
        }
    }

    return slots;
}

// Get available time slots for a specific date and dentist
router.get('/available-slots', (req, res) => {
    try {
        const { date, dentist_id } = req.query;

        if (!date || !dentist_id) {
            return res.status(400).json({ error: 'Date and dentist_id are required' });
        }

        // Get day of week (0 = Sunday, 6 = Saturday)
        const dayOfWeek = new Date(date).getDay();

        // Get active booking slots for this day
        const bookingSlots = db.prepare(`
      SELECT * FROM booking_slots 
      WHERE day_of_week = ? AND is_active = 1
    `).all(dayOfWeek);

        if (bookingSlots.length === 0) {
            return res.json({ available_slots: [], message: 'No booking slots available for this day' });
        }

        // Generate all possible time slots
        let allSlots = [];
        for (const slot of bookingSlots) {
            const slots = generateTimeSlots(slot.start_time, slot.end_time, slot.slot_duration || 30);
            allSlots = [...allSlots, ...slots];
        }

        // Get already booked slots for this dentist on this date
        const bookedSlots = db.prepare(`
      SELECT appointment_time FROM appointments 
      WHERE dentist_id = ? AND appointment_date = ? AND status != 'cancelled'
    `).all(dentist_id, date).map(a => a.appointment_time);

        // Filter out booked slots
        const availableSlots = allSlots.filter(slot => !bookedSlots.includes(slot));

        res.json({ available_slots: availableSlots.sort() });
    } catch (error) {
        console.error('Get available slots error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get all appointments (admin sees all, patients see their own)
router.get('/', (req, res) => {
    try {
        const { status, date, dentist_id, patient_phone } = req.query;

        let query = `
      SELECT 
        a.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.phone as patient_phone,
        p.email as patient_email,
        d.first_name as dentist_first_name,
        d.last_name as dentist_last_name,
        d.specialty as dentist_specialty,
        s.name as service_name,
        s.duration_minutes,
        s.price as service_price
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN dentists d ON a.dentist_id = d.id
      JOIN services s ON a.service_id = s.id
      WHERE 1=1
    `;

        const params = [];

        if (status) {
            query += ' AND a.status = ?';
            params.push(status);
        }

        if (date) {
            query += ' AND a.appointment_date = ?';
            params.push(date);
        }

        if (dentist_id) {
            query += ' AND a.dentist_id = ?';
            params.push(dentist_id);
        }

        if (patient_phone) {
            query += ' AND p.phone = ?';
            params.push(patient_phone);
        }

        query += ' ORDER BY a.appointment_date DESC, a.appointment_time ASC';

        const appointments = db.prepare(query).all(...params);
        res.json(appointments);
    } catch (error) {
        console.error('Get appointments error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get single appointment
router.get('/:id', (req, res) => {
    try {
        const appointment = db.prepare(`
      SELECT 
        a.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.phone as patient_phone,
        d.first_name as dentist_first_name,
        d.last_name as dentist_last_name,
        s.name as service_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN dentists d ON a.dentist_id = d.id
      JOIN services s ON a.service_id = s.id
      WHERE a.id = ?
    `).get(req.params.id);

        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        res.json(appointment);
    } catch (error) {
        console.error('Get appointment error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create appointment (public - for patients)
router.post('/', (req, res) => {
    try {
        const {
            patient_first_name,
            patient_last_name,
            patient_phone,
            patient_email,
            dentist_id,
            service_id,
            appointment_date,
            appointment_time,
            notes
        } = req.body;

        // Validate required fields
        if (!patient_first_name || !patient_last_name || !patient_phone ||
            !dentist_id || !service_id || !appointment_date || !appointment_time) {
            return res.status(400).json({ error: 'All required fields must be provided' });
        }

        // Check if slot is available
        const existingAppointment = db.prepare(`
      SELECT id FROM appointments 
      WHERE dentist_id = ? AND appointment_date = ? AND appointment_time = ? AND status != 'cancelled'
    `).get(dentist_id, appointment_date, appointment_time);

        if (existingAppointment) {
            return res.status(409).json({ error: 'This time slot is already booked' });
        }

        // Find or create patient
        let patient = db.prepare('SELECT * FROM patients WHERE phone = ?').get(patient_phone);

        if (!patient) {
            const patientResult = db.prepare(`
        INSERT INTO patients (first_name, last_name, phone, email)
        VALUES (?, ?, ?, ?)
      `).run(patient_first_name, patient_last_name, patient_phone, patient_email || '');

            patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(patientResult.lastInsertRowid);
        }

        // Create appointment
        const result = db.prepare(`
      INSERT INTO appointments (patient_id, dentist_id, service_id, appointment_date, appointment_time, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(patient.id, dentist_id, service_id, appointment_date, appointment_time, notes || '');

        const appointment = db.prepare(`
      SELECT 
        a.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.phone as patient_phone,
        d.first_name as dentist_first_name,
        d.last_name as dentist_last_name,
        s.name as service_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN dentists d ON a.dentist_id = d.id
      JOIN services s ON a.service_id = s.id
      WHERE a.id = ?
    `).get(result.lastInsertRowid);

        res.status(201).json({
            message: 'Appointment booked successfully',
            appointment
        });
    } catch (error) {
        console.error('Create appointment error:', error);
        if (error.message.includes('UNIQUE constraint failed')) {
            return res.status(409).json({ error: 'This time slot is already booked' });
        }
        res.status(500).json({ error: 'Server error' });
    }
});

// Update appointment status (admin only)
router.put('/:id/status', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { status } = req.body;

        if (!status || !['pending', 'approved', 'cancelled'].includes(status)) {
            return res.status(400).json({ error: 'Valid status is required (pending, approved, cancelled)' });
        }

        const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, req.params.id);

        const appointment = db.prepare(`
      SELECT 
        a.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        d.first_name as dentist_first_name,
        d.last_name as dentist_last_name,
        s.name as service_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN dentists d ON a.dentist_id = d.id
      JOIN services s ON a.service_id = s.id
      WHERE a.id = ?
    `).get(req.params.id);

        res.json(appointment);
    } catch (error) {
        console.error('Update appointment status error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
