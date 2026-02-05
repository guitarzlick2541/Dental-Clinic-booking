// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadAppointments();
});

// Load appointments with filters
async function loadAppointments() {
    const filters = {
        status: document.getElementById('filter-status').value,
        date: document.getElementById('filter-date').value
    };

    // Remove empty filters
    Object.keys(filters).forEach(key => {
        if (!filters[key]) delete filters[key];
    });

    try {
        const appointments = await api.appointments.getAll(filters);
        renderAppointmentsTable(appointments);
    } catch (error) {
        console.error('Error loading appointments:', error);
        showAlert('ไม่สามารถโหลดข้อมูลการนัดหมายได้', 'error');
    }
}

// Render appointments table
function renderAppointmentsTable(appointments) {
    const tbody = document.getElementById('appointments-table');

    if (!appointments || appointments.length === 0) {
        tbody.innerHTML = `
      <tr>
        <td colspan="9" class="text-center p-6">
          <div class="empty-state" style="padding: var(--spacing-4);">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" x2="16" y1="2" y2="6"></line><line x1="8" x2="8" y1="2" y2="6"></line><line x1="3" x2="21" y1="10" y2="10"></line></svg>
            <p>ไม่พบการนัดหมาย</p>
          </div>
        </td>
      </tr>
    `;
        return;
    }

    tbody.innerHTML = appointments.map(a => `
    <tr>
      <td><span class="font-medium">#${String(a.id).padStart(6, '0')}</span></td>
      <td>${a.patient_first_name} ${a.patient_last_name}</td>
      <td>${a.patient_phone}</td>
      <td>${a.service_name}</td>
      <td>${a.dentist_first_name} ${a.dentist_last_name}</td>
      <td>${formatDate(a.appointment_date)}</td>
      <td>${formatTime(a.appointment_time)} น.</td>
      <td><span class="badge ${getStatusBadgeClass(a.status)}">${getStatusText(a.status)}</span></td>
      <td>
        <div class="flex gap-2">
          ${a.status === 'pending' ? `
            <button class="btn btn-sm btn-success" onclick="updateStatus(${a.id}, 'approved')" title="ยืนยัน">
              ${getIcon('check-circle', 16)}
            </button>
            <button class="btn btn-sm btn-danger" onclick="updateStatus(${a.id}, 'cancelled')" title="ยกเลิก">
              ${getIcon('x-circle', 16)}
            </button>
          ` : ''}
          ${a.status === 'approved' ? `
            <button class="btn btn-sm btn-danger" onclick="updateStatus(${a.id}, 'cancelled')" title="ยกเลิก">
              ${getIcon('x-circle', 16)}
            </button>
          ` : ''}
          ${a.status === 'cancelled' ? `
            <button class="btn btn-sm btn-secondary" onclick="updateStatus(${a.id}, 'pending')" title="เปลี่ยนเป็นรอยืนยัน">
              ${getIcon('clock', 16)}
            </button>
          ` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

// Update appointment status
async function updateStatus(id, status) {
    const statusText = {
        pending: 'รอยืนยัน',
        approved: 'ยืนยัน',
        cancelled: 'ยกเลิก'
    };

    if (!confirm(`ต้องการเปลี่ยนสถานะเป็น "${statusText[status]}" หรือไม่?`)) {
        return;
    }

    try {
        await api.appointments.updateStatus(id, status);
        showAlert('อัพเดทสถานะสำเร็จ', 'success');
        loadAppointments();
    } catch (error) {
        console.error('Error updating status:', error);
        showAlert(error.message || 'เกิดข้อผิดพลาด', 'error');
    }
}

// Apply filters
function applyFilters() {
    loadAppointments();
}

// Clear filters
function clearFilters() {
    document.getElementById('filter-status').value = '';
    document.getElementById('filter-date').value = '';
    loadAppointments();
}
