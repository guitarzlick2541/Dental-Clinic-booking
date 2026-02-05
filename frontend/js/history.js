// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    // Check for stored phone from last booking
    const lastPhone = localStorage.getItem('lastBookingPhone');
    if (lastPhone) {
        document.getElementById('search-phone').value = lastPhone;
        searchAppointments(lastPhone);
    }

    // Setup search form
    document.getElementById('search-form').addEventListener('submit', handleSearch);
});

// Handle search form submission
async function handleSearch(e) {
    e.preventDefault();
    const phone = document.getElementById('search-phone').value.trim();

    if (!phone) {
        showAlert('กรุณากรอกเบอร์โทรศัพท์', 'warning');
        return;
    }

    await searchAppointments(phone);
}

// Search appointments by phone
async function searchAppointments(phone) {
    const container = document.getElementById('results-container');
    showLoading(container);

    try {
        const appointments = await api.appointments.getAll({ patient_phone: phone });
        renderResults(appointments);
    } catch (error) {
        console.error('Error searching appointments:', error);
        showAlert('เกิดข้อผิดพลาดในการค้นหา กรุณาลองใหม่', 'error');
        showEmptyState(container, 'เกิดข้อผิดพลาดในการค้นหา');
    }
}

// Render search results
function renderResults(appointments) {
    const container = document.getElementById('results-container');

    if (!appointments || appointments.length === 0) {
        container.innerHTML = `
      <div class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" x2="16" y1="2" y2="6"></line><line x1="8" x2="8" y1="2" y2="6"></line><line x1="3" x2="21" y1="10" y2="10"></line></svg>
        <p>ไม่พบประวัติการนัดหมาย</p>
        <a href="/#booking" class="btn btn-primary mt-4">จองนัดหมายใหม่</a>
      </div>
    `;
        return;
    }

    // Separate appointments into upcoming and past
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = appointments.filter(a => {
        const appointmentDate = new Date(a.appointment_date);
        return appointmentDate >= today && a.status !== 'cancelled';
    });

    const past = appointments.filter(a => {
        const appointmentDate = new Date(a.appointment_date);
        return appointmentDate < today || a.status === 'cancelled';
    });

    let html = '';

    // Upcoming appointments
    if (upcoming.length > 0) {
        html += `
      <div class="mb-6">
        <h3 class="mb-4">นัดหมายที่กำลังจะมาถึง</h3>
        <div class="grid gap-4">
          ${upcoming.map(a => renderAppointmentCard(a, true)).join('')}
        </div>
      </div>
    `;
    }

    // Past appointments
    if (past.length > 0) {
        html += `
      <div>
        <h3 class="mb-4">ประวัติการนัดหมาย</h3>
        <div class="table-container card">
          <table class="table">
            <thead>
              <tr>
                <th>รหัส</th>
                <th>วันที่</th>
                <th>เวลา</th>
                <th>บริการ</th>
                <th>ทันตแพทย์</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              ${past.map(a => `
                <tr>
                  <td>#${String(a.id).padStart(6, '0')}</td>
                  <td>${formatDate(a.appointment_date)}</td>
                  <td>${formatTime(a.appointment_time)} น.</td>
                  <td>${a.service_name}</td>
                  <td>${a.dentist_first_name} ${a.dentist_last_name}</td>
                  <td><span class="badge ${getStatusBadgeClass(a.status)}">${getStatusText(a.status)}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    }

    container.innerHTML = html;
}

// Render single appointment card (for upcoming)
function renderAppointmentCard(appointment, isUpcoming = false) {
    return `
    <div class="card">
      <div class="card-body">
        <div class="flex justify-between items-start mb-4">
          <div>
            <span class="text-small text-muted">รหัสนัดหมาย</span>
            <p class="font-bold">#${String(appointment.id).padStart(6, '0')}</p>
          </div>
          <span class="badge ${getStatusBadgeClass(appointment.status)}">${getStatusText(appointment.status)}</span>
        </div>
        
        <div class="grid grid-2 gap-4">
          <div>
            <span class="text-small text-muted">บริการ</span>
            <p class="font-medium">${appointment.service_name}</p>
          </div>
          <div>
            <span class="text-small text-muted">ทันตแพทย์</span>
            <p class="font-medium">${appointment.dentist_first_name} ${appointment.dentist_last_name}</p>
          </div>
          <div>
            <span class="text-small text-muted">วันที่</span>
            <p class="font-medium">${formatDate(appointment.appointment_date)}</p>
          </div>
          <div>
            <span class="text-small text-muted">เวลา</span>
            <p class="font-medium">${formatTime(appointment.appointment_time)} น.</p>
          </div>
        </div>
        
        ${isUpcoming && appointment.status === 'pending' ? `
          <div class="mt-4 p-4" style="background: var(--pending-bg); border-radius: var(--radius-lg);">
            <p class="text-small" style="color: var(--pending-text);">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline; vertical-align: middle; margin-right: 4px;"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              กำลังรอการยืนยันจากคลินิก
            </p>
          </div>
        ` : ''}
        
        ${isUpcoming && appointment.status === 'approved' ? `
          <div class="mt-4 p-4" style="background: var(--approved-bg); border-radius: var(--radius-lg);">
            <p class="text-small" style="color: var(--approved-text);">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline; vertical-align: middle; margin-right: 4px;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
              ยืนยันการนัดหมายแล้ว กรุณามาตามเวลานัด
            </p>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}
