const express = require('express');
const cors = require('cors');
const path = require('path');

// Import database initialization
const { initDatabase } = require('./config/database');
const { initializeDatabase } = require('./models/db-init');

// Import routes
const authRoutes = require('./routes/auth');
const servicesRoutes = require('./routes/services');
const dentistsRoutes = require('./routes/dentists');
const appointmentsRoutes = require('./routes/appointments');
const dashboardRoutes = require('./routes/dashboard');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from frontend directory
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/dentists', dentistsRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve frontend for any other routes
app.get('*', (req, res) => {
    if (req.path.startsWith('/admin')) {
        res.sendFile(path.join(__dirname, '..', 'frontend', req.path.endsWith('.html') ? req.path : `${req.path}.html`));
    } else {
        res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Initialize database and start server
async function startServer() {
    try {
        await initDatabase();
        initializeDatabase();

        app.listen(PORT, () => {
            console.log(`
╔═══════════════════════════════════════════════════════════╗
║     🦷 Dental Clinic Booking System Server Started 🦷     ║
╠═══════════════════════════════════════════════════════════╣
║                                                           ║
║  Patient Portal:  http://localhost:${PORT}                   ║
║  Admin Login:     http://localhost:${PORT}/admin/login.html  ║
║                                                           ║
║  API Endpoints:   http://localhost:${PORT}/api               ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
      `);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();

module.exports = app;
