const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Get all dentists (public)
router.get('/', (req, res) => {
    try {
        const includeInactive = req.query.all === 'true';
        const query = includeInactive
            ? 'SELECT * FROM dentists ORDER BY first_name, last_name'
            : 'SELECT * FROM dentists WHERE is_active = 1 ORDER BY first_name, last_name';

        const dentists = db.prepare(query).all();
        res.json(dentists);
    } catch (error) {
        console.error('Get dentists error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get single dentist
router.get('/:id', (req, res) => {
    try {
        const dentist = db.prepare('SELECT * FROM dentists WHERE id = ?').get(req.params.id);

        if (!dentist) {
            return res.status(404).json({ error: 'Dentist not found' });
        }

        res.json(dentist);
    } catch (error) {
        console.error('Get dentist error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create dentist (admin only)
router.post('/', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { first_name, last_name, specialty, phone, email, bio, image_url } = req.body;

        if (!first_name || !last_name) {
            return res.status(400).json({ error: 'First name and last name are required' });
        }

        const result = db.prepare(`
      INSERT INTO dentists (first_name, last_name, specialty, phone, email, bio, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(first_name, last_name, specialty || '', phone || '', email || '', bio || '', image_url || '');

        const dentist = db.prepare('SELECT * FROM dentists WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(dentist);
    } catch (error) {
        console.error('Create dentist error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update dentist (admin only)
router.put('/:id', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { first_name, last_name, specialty, phone, email, bio, image_url, is_active } = req.body;

        const existing = db.prepare('SELECT * FROM dentists WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ error: 'Dentist not found' });
        }

        db.prepare(`
      UPDATE dentists 
      SET first_name = ?, last_name = ?, specialty = ?, phone = ?, email = ?, bio = ?, image_url = ?, is_active = ?
      WHERE id = ?
    `).run(
            first_name || existing.first_name,
            last_name || existing.last_name,
            specialty !== undefined ? specialty : existing.specialty,
            phone !== undefined ? phone : existing.phone,
            email !== undefined ? email : existing.email,
            bio !== undefined ? bio : existing.bio,
            image_url !== undefined ? image_url : existing.image_url,
            is_active !== undefined ? is_active : existing.is_active,
            req.params.id
        );

        const dentist = db.prepare('SELECT * FROM dentists WHERE id = ?').get(req.params.id);
        res.json(dentist);
    } catch (error) {
        console.error('Update dentist error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete dentist (soft delete, admin only)
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM dentists WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ error: 'Dentist not found' });
        }

        db.prepare('UPDATE dentists SET is_active = 0 WHERE id = ?').run(req.params.id);
        res.json({ message: 'Dentist deactivated successfully' });
    } catch (error) {
        console.error('Delete dentist error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
