// Current selected date
let currentDate = new Date().toISOString().split('T')[0];

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    setupDateNavigation();
    loadSchedule();
});

// Setup date navigation
function setupDateNavigation() {
    const dateInput = document.getElementById('schedule-date');
    dateInput.value = currentDate;

    dateInput.addEventListener('change', (e) => {
        currentDate = e.target.value;
        loadSchedule();
    });

    document.getElementById('prev-day').addEventListener('click', () => {
        const date = new Date(currentDate);
        date.setDate(date.getDate() - 1);
        currentDate = date.toISOString().split('T')[0];
        dateInput.value = currentDate;
        loadSchedule();
    });

    document.getElementById('next-day').addEventListener('click', () => {
        const date = new Date(currentDate);
        date.setDate(date.getDate() + 1);
        currentDate = date.toISOString().split('T')[0];
        dateInput.value = currentDate;
        loadSchedule();
    });
}

// Go to today
function goToToday() {
    currentDate = new Date().toISOString().split('T')[0];
    document.getElementById('schedule-date').value = currentDate;
    loadSchedule();
}

// Load schedule for current date
async function loadSchedule() {
    const container = document.getElementById('schedule-container');
    container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

    try {
        const result = await api.dashboard.getSchedule(currentDate);
        renderSchedule(result);
    } catch (error) {
        console.error('Error loading schedule:', error);
        container.innerHTML = '<p class="text-muted text-center">ไม่สามารถโหลดตารางนัดหมายได้</p>';
    }
}

// Render schedule by dentist
function renderSchedule(result) {
    const container = document.getElementById('schedule-container');
    const { schedule } = result;

    if (!schedule || schedule.length === 0) {
        container.innerHTML = `
      <div class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
        <p>ไม่มีข้อมูลทันตแพทย์</p>
      </div>
    `;
        return;
    }

    container.innerHTML = `
    <div class="grid gap-6">
      ${schedule.map(item => renderDentistSchedule(item)).join('')}
    </div>
  `;
}

// Render single dentist's schedule
function renderDentistSchedule(item) {
    const { dentist, appointments } = item;

    return `
    <div class="card">
      <div class="card-header flex items-center gap-4">
        <div class="stat-icon green" style="width: 48px; height: 48px;">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
        </div>
        <div>
          <h4>${dentist.first_name} ${dentist.last_name}</h4>
          <p class="text-small text-muted">${dentist.specialty || 'ทันตแพทย์ทั่วไป'}</p>
        </div>
        <span class="badge badge-approved" style="margin-left: auto;">${appointments.length} นัดหมาย</span>
      </div>
      <div class="card-body">
        ${appointments.length === 0 ? `
          <p class="text-muted text-center">ไม่มีนัดหมายวันนี้</p>
        ` : `
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>เวลา</th>
                  <th>ผู้ป่วย</th>
                  <th>บริการ</th>
                  <th>สถานะ</th>
                  <th>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                ${appointments.map(a => `
                  <tr>
                    <td>
                      <span class="font-medium">${formatTime(a.appointment_time)} น.</span>
                      <span class="text-small text-muted"> (${a.duration_minutes} นาที)</span>
                    </td>
                    <td>
                      <div>${a.patient_first_name} ${a.patient_last_name}</div>
                      <div class="text-small text-muted">${a.patient_phone}</div>
                    </td>
                    <td>${a.service_name}</td>
                    <td><span class="badge ${getStatusBadgeClass(a.status)}">${getStatusText(a.status)}</span></td>
                    <td>
                      <div class="flex gap-2">
                        ${a.status === 'pending' ? `
                          <button class="btn btn-sm btn-success" onclick="updateStatus(${a.id}, 'approved')">
                            ${getIcon('check-circle', 16)}
                          </button>
                          <button class="btn btn-sm btn-danger" onclick="updateStatus(${a.id}, 'cancelled')">
                            ${getIcon('x-circle', 16)}
                          </button>
                        ` : ''}
                        ${a.status === 'approved' ? `
                          <button class="btn btn-sm btn-danger" onclick="updateStatus(${a.id}, 'cancelled')">
                            ${getIcon('x-circle', 16)}
                          </button>
                        ` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    </div>
  `;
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
        loadSchedule();
    } catch (error) {
        console.error('Error updating status:', error);
        showAlert(error.message || 'เกิดข้อผิดพลาด', 'error');
    }
}
