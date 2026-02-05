const bcrypt = require('bcryptjs');
const { initDatabase, db } = require('./config/database');
const { initializeDatabase } = require('./models/db-init');

async function seed() {
    console.log('🌱 Starting database seed...\n');

    // Initialize database first
    await initDatabase();

    // Initialize tables
    initializeDatabase();

    // Clear existing data
    console.log('Clearing existing data...');
    db.exec('DELETE FROM appointments');
    db.exec('DELETE FROM patients');
    db.exec('DELETE FROM dentists');
    db.exec('DELETE FROM services');
    db.exec('DELETE FROM booking_slots');
    db.exec('DELETE FROM users');

    console.log('✓ Existing data cleared\n');

    // Seed Admin User
    console.log('Creating admin user...');
    const adminPassword = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO users (email, password_hash, role)
      VALUES (?, ?, ?)
    `).run('admin@clinic.com', adminPassword, 'admin');
    console.log('✓ Admin created: admin@clinic.com / admin123\n');

    // Seed Dentists
    console.log('Creating dentists...');
    const dentists = [
        {
            first_name: 'Dr. Sarah',
            last_name: 'Johnson',
            specialty: 'General Dentistry',
            phone: '02-123-4567',
            email: 'sarah.j@dentalclinic.com',
            bio: 'Dr. Sarah Johnson has over 10 years of experience in general dentistry. She specializes in preventive care and patient education.'
        },
        {
            first_name: 'Dr. Michael',
            last_name: 'Chen',
            specialty: 'Orthodontics',
            phone: '02-123-4568',
            email: 'michael.c@dentalclinic.com',
            bio: 'Dr. Michael Chen is a certified orthodontist with expertise in braces and Invisalign treatments.'
        }
    ];

    dentists.forEach(d => {
        db.prepare(`
        INSERT INTO dentists (first_name, last_name, specialty, phone, email, bio)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(d.first_name, d.last_name, d.specialty, d.phone, d.email, d.bio);
    });
    console.log(`✓ Created ${dentists.length} dentists\n`);

    // Seed Services
    console.log('Creating dental services...');
    const services = [
        {
            name: 'Dental Checkup & Cleaning',
            description: 'Comprehensive oral examination and professional teeth cleaning.',
            duration_minutes: 30,
            price: 800,
            icon: 'stethoscope'
        },
        {
            name: 'Teeth Whitening',
            description: 'Professional whitening treatment to brighten your smile.',
            duration_minutes: 60,
            price: 3500,
            icon: 'sparkles'
        },
        {
            name: 'Dental Filling',
            description: 'Tooth restoration using high-quality composite materials.',
            duration_minutes: 45,
            price: 1500,
            icon: 'shield'
        },
        {
            name: 'Tooth Extraction',
            description: 'Safe tooth removal procedure with local anesthesia.',
            duration_minutes: 30,
            price: 1200,
            icon: 'activity'
        }
    ];

    services.forEach(s => {
        db.prepare(`
        INSERT INTO services (name, description, duration_minutes, price, icon)
        VALUES (?, ?, ?, ?, ?)
      `).run(s.name, s.description, s.duration_minutes, s.price, s.icon);
    });
    console.log(`✓ Created ${services.length} services\n`);

    // Seed Booking Slots (Mon-Sat, 9AM-5PM, 30-minute slots)
    console.log('Creating booking slots...');
    for (let day = 1; day <= 6; day++) {
        db.prepare(`
        INSERT INTO booking_slots (day_of_week, start_time, end_time, slot_duration)
        VALUES (?, ?, ?, ?)
      `).run(day, '09:00', '17:00', 30);
    }
    console.log('✓ Created booking slots (Mon-Sat, 9AM-5PM)\n');

    // Seed Sample Patients
    console.log('Creating sample patients...');
    const patients = [
        { first_name: 'John', last_name: 'Smith', phone: '081-234-5678', email: 'john.smith@email.com' },
        { first_name: 'Emily', last_name: 'Davis', phone: '082-345-6789', email: 'emily.d@email.com' },
        { first_name: 'Robert', last_name: 'Wilson', phone: '083-456-7890', email: 'r.wilson@email.com' }
    ];

    patients.forEach(p => {
        db.prepare(`
        INSERT INTO patients (first_name, last_name, phone, email)
        VALUES (?, ?, ?, ?)
      `).run(p.first_name, p.last_name, p.phone, p.email);
    });
    console.log(`✓ Created ${patients.length} sample patients\n`);

    // Seed Sample Appointments
    console.log('Creating sample appointments...');

    const today = new Date();
    const formatDate = (date) => date.toISOString().split('T')[0];

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dayAfter = new Date(today);
    dayAfter.setDate(dayAfter.getDate() + 2);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    const appointments = [
        { patient_id: 1, dentist_id: 1, service_id: 1, date: formatDate(today), time: '09:30', status: 'approved' },
        { patient_id: 2, dentist_id: 2, service_id: 2, date: formatDate(today), time: '10:00', status: 'approved' },
        { patient_id: 3, dentist_id: 1, service_id: 3, date: formatDate(tomorrow), time: '14:00', status: 'pending' },
        { patient_id: 1, dentist_id: 2, service_id: 4, date: formatDate(dayAfter), time: '11:00', status: 'pending' },
        { patient_id: 2, dentist_id: 1, service_id: 1, date: formatDate(yesterday), time: '09:00', status: 'approved' },
        { patient_id: 3, dentist_id: 2, service_id: 2, date: formatDate(twoDaysAgo), time: '15:30', status: 'cancelled' }
    ];

    appointments.forEach(a => {
        db.prepare(`
        INSERT INTO appointments (patient_id, dentist_id, service_id, appointment_date, appointment_time, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(a.patient_id, a.dentist_id, a.service_id, a.date, a.time, a.status);
    });
    console.log(`✓ Created ${appointments.length} sample appointments\n`);

    console.log('═══════════════════════════════════════════════════════');
    console.log('✅ Database seeding completed successfully!');
    console.log('═══════════════════════════════════════════════════════');
    console.log('\n📋 Summary:');
    console.log(`   • 1 Admin user (admin@clinic.com / admin123)`);
    console.log(`   • ${dentists.length} Dentists`);
    console.log(`   • ${services.length} Services`);
    console.log(`   • ${patients.length} Patients`);
    console.log(`   • ${appointments.length} Appointments`);
    console.log('\n🚀 Run "npm run dev" to start the server\n');
}

seed().catch(console.error);
