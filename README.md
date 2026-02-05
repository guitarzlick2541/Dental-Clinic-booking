# Dental Clinic Booking System

ระบบจองนัดหมายคลินิกทันตกรรมออนไลน์ สำหรับให้ผู้ป่วยจองคิวออนไลน์ และให้พนักงานคลินิกจัดการนัดหมายผ่าน Dashboard

## 🦷 Features

### สำหรับผู้ป่วย (Patient)
- ดูรายการบริการทันตกรรม
- ดูข้อมูลทันตแพทย์
- จองนัดหมายออนไลน์ (เลือกบริการ → ทันตแพทย์ → วันเวลา → กรอกข้อมูล)
- ตรวจสอบประวัติการนัดหมาย

### สำหรับผู้ดูแลระบบ (Admin)
- Dashboard แสดงสถิติและแนวโน้มการนัดหมาย
- จัดการบริการ (CRUD)
- จัดการทันตแพทย์ (CRUD)
- อนุมัติ/ยกเลิกการนัดหมาย
- ดูตารางนัดหมายรายวัน

## 🛠 Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: SQLite3 (better-sqlite3)
- **Frontend**: Vanilla HTML/CSS/JS
- **Auth**: JWT + bcryptjs
- **Charts**: Chart.js

## 📁 Project Structure

```
Dental Clinic Booking System/
├── backend/
│   ├── server.js          # Express server
│   ├── config/            # Database configuration
│   ├── middleware/        # JWT authentication
│   ├── models/            # Database schema
│   ├── routes/            # API endpoints
│   └── seed.js            # Test data seeder
├── frontend/
│   ├── index.html         # Patient booking page
│   ├── history.html       # Appointment history
│   ├── css/styles.css     # Global styles
│   ├── js/                # Client-side scripts
│   └── admin/             # Admin dashboard
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm

### Installation

1. **Install dependencies**
```bash
cd backend
npm install
```

2. **Initialize database and seed data**
```bash
npm run seed
```

3. **Start the server**
```bash
npm run dev
```

4. **Open in browser**
- Patient Portal: http://localhost:3000
- Admin Login: http://localhost:3000/admin/login.html

### Default Admin Account
- **Email**: admin@clinic.com
- **Password**: admin123

## 📊 Database Schema

| Table | Description |
|-------|-------------|
| users | User authentication (admin/patient) |
| patients | Patient information |
| dentists | Dentist profiles |
| services | Dental services |
| appointments | Booking records |
| booking_slots | Available time slots |

## 🎨 Design

- **Color Palette**: Soft blue (#4A90A4), green (#7FB069), light gray
- **Typography**: Inter font
- **Icons**: Lucide Icons (inline SVG)
- **Layout**: Card-based, responsive design

## 📝 API Endpoints

### Auth
- `POST /api/auth/login` - Admin login
- `GET /api/auth/me` - Get current user

### Services
- `GET /api/services` - List services
- `POST /api/services` - Create service (admin)
- `PUT /api/services/:id` - Update service (admin)
- `DELETE /api/services/:id` - Deactivate service (admin)

### Dentists
- `GET /api/dentists` - List dentists
- `POST /api/dentists` - Create dentist (admin)
- `PUT /api/dentists/:id` - Update dentist (admin)
- `DELETE /api/dentists/:id` - Deactivate dentist (admin)

### Appointments
- `GET /api/appointments` - List appointments
- `GET /api/appointments/available-slots` - Get available time slots
- `POST /api/appointments` - Create appointment
- `PUT /api/appointments/:id/status` - Update status (admin)

### Dashboard
- `GET /api/dashboard/stats` - Statistics
- `GET /api/dashboard/today` - Today's appointments
- `GET /api/dashboard/trends` - Appointment trends
- `GET /api/dashboard/schedule` - Daily schedule by dentist

## 🧪 Test Data

The seed script creates:
- 1 Admin user
- 2 Dentists (General & Orthodontist)
- 4 Dental services (Checkup, Whitening, Filling, Extraction)
- 3 Sample patients
- 6 Sample appointments (mixed statuses)

## 📄 License

MIT License
