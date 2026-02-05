const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Get all services (public)
router.get('/', (req, res) => {
    try {
        const includeInactive = req.query.all === 'true';
        const query = includeInactive
            ? 'SELECT * FROM services ORDER BY name'
            : 'SELECT * FROM services WHERE is_active = 1 ORDER BY name';

        const services = db.prepare(query).all();
        res.json(services);
    } catch (error) {
        console.error('Get services error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get single service
router.get('/:id', (req, res) => {
    try {
        const service = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);

        if (!service) {
            return res.status(404).json({ error: 'Service not found' });
        }

        res.json(service);
    } catch (error) {
        console.error('Get service error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create service (admin only)
router.post('/', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { name, description, duration_minutes, price, icon } = req.body;

        if (!name || !price) {
            return res.status(400).json({ error: 'Name and price are required' });
        }

        const result = db.prepare(`
      INSERT INTO services (name, description, duration_minutes, price, icon)
      VALUES (?, ?, ?, ?, ?)
    `).run(name, description || '', duration_minutes || 30, price, icon || 'stethoscope');

        const service = db.prepare('SELECT * FROM services WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(service);
    } catch (error) {
        console.error('Create service error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update service (admin only)
router.put('/:id', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { name, description, duration_minutes, price, icon, is_active } = req.body;

        const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ error: 'Service not found' });
        }

        db.prepare(`
      UPDATE services 
      SET name = ?, description = ?, duration_minutes = ?, price = ?, icon = ?, is_active = ?
      WHERE id = ?
    `).run(
            name || existing.name,
            description !== undefined ? description : existing.description,
            duration_minutes || existing.duration_minutes,
            price !== undefined ? price : existing.price,
            icon || existing.icon,
            is_active !== undefined ? is_active : existing.is_active,
            req.params.id
        );

        const service = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
        res.json(service);
    } catch (error) {
        console.error('Update service error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete service (soft delete, admin only)
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ error: 'Service not found' });
        }

        db.prepare('UPDATE services SET is_active = 0 WHERE id = ?').run(req.params.id);
        res.json({ message: 'Service deactivated successfully' });
    } catch (error) {
        console.error('Delete service error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
