const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Get dashboard statistics
router.get('/stats', authenticateToken, requireAdmin, (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    // Today's appointments count
    const todayCount = db.prepare(`
      SELECT COUNT(*) as count FROM appointments 
      WHERE appointment_date = ?
    `).get(today).count;

    // Total appointments
    const totalCount = db.prepare('SELECT COUNT(*) as count FROM appointments').get().count;

    // Count by status
    const pendingCount = db.prepare(`
      SELECT COUNT(*) as count FROM appointments WHERE status = 'pending'
    `).get().count;

    const approvedCount = db.prepare(`
      SELECT COUNT(*) as count FROM appointments WHERE status = 'approved'
    `).get().count;

    const cancelledCount = db.prepare(`
      SELECT COUNT(*) as count FROM appointments WHERE status = 'cancelled'
    `).get().count;

    // Active dentists count
    const dentistsCount = db.prepare(`
      SELECT COUNT(*) as count FROM dentists WHERE is_active = 1
    `).get().count;

    // Active services count
    const servicesCount = db.prepare(`
      SELECT COUNT(*) as count FROM services WHERE is_active = 1
    `).get().count;

    // Total patients count
    const patientsCount = db.prepare('SELECT COUNT(*) as count FROM patients').get().count;

    res.json({
      today: todayCount,
      total: totalCount,
      pending: pendingCount,
      approved: approvedCount,
      cancelled: cancelledCount,
      dentists: dentistsCount,
      services: servicesCount,
      patients: patientsCount
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get today's appointments
router.get('/today', authenticateToken, requireAdmin, (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const appointments = db.prepare(`
      SELECT 
        a.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.phone as patient_phone,
        d.first_name as dentist_first_name,
        d.last_name as dentist_last_name,
        s.name as service_name,
        s.duration_minutes
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN dentists d ON a.dentist_id = d.id
      JOIN services s ON a.service_id = s.id
      WHERE a.appointment_date = ?
      ORDER BY a.appointment_time ASC
    `).all(today);

    res.json(appointments);
  } catch (error) {
    console.error('Get today appointments error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get appointment trends (last 7 or 30 days)
router.get('/trends', authenticateToken, requireAdmin, (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;

    const trends = db.prepare(`
      SELECT 
        appointment_date as date,
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
      FROM appointments
      WHERE appointment_date >= date('now', '-' || ? || ' days')
      GROUP BY appointment_date
      ORDER BY appointment_date ASC
    `).all(days);

    res.json(trends);
  } catch (error) {
    console.error('Get trends error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get schedule for a specific date
router.get('/schedule', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { date } = req.query;
    const scheduleDate = date || new Date().toISOString().split('T')[0];

    const appointments = db.prepare(`
      SELECT 
        a.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.phone as patient_phone,
        d.id as dentist_id,
        d.first_name as dentist_first_name,
        d.last_name as dentist_last_name,
        d.specialty as dentist_specialty,
        s.name as service_name,
        s.duration_minutes
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN dentists d ON a.dentist_id = d.id
      JOIN services s ON a.service_id = s.id
      WHERE a.appointment_date = ?
      ORDER BY d.first_name, a.appointment_time ASC
    `).all(scheduleDate);

    // Get all active dentists for the schedule
    const dentists = db.prepare(`
      SELECT id, first_name, last_name, specialty 
      FROM dentists 
      WHERE is_active = 1 
      ORDER BY first_name
    `).all();

    // Group appointments by dentist
    const scheduleByDentist = dentists.map(dentist => ({
      dentist,
      appointments: appointments.filter(a => a.dentist_id === dentist.id)
    }));

    res.json({
      date: scheduleDate,
      schedule: scheduleByDentist
    });
  } catch (error) {
    console.error('Get schedule error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
