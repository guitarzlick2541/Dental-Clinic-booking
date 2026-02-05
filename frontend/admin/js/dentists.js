// Current editing dentist
let editingDentistId = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadDentists();
});

// Load all dentists
async function loadDentists() {
    try {
        const dentists = await api.dentists.getAll(true); // Include inactive
        renderDentistsGrid(dentists);
    } catch (error) {
        console.error('Error loading dentists:', error);
        showAlert('ไม่สามารถโหลดข้อมูลทันตแพทย์ได้', 'error');
    }
}

// Render dentists grid
function renderDentistsGrid(dentists) {
    const container = document.getElementById('dentists-grid');

    if (!dentists || dentists.length === 0) {
        container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
        <p>ยังไม่มีข้อมูลทันตแพทย์</p>
      </div>
    `;
        return;
    }

    container.innerHTML = dentists.map(dentist => `
    <div class="card ${!dentist.is_active ? 'opacity-60' : ''}">
      <div class="card-body">
        <div class="flex items-start gap-4">
          <div class="stat-icon ${dentist.is_active ? 'green' : 'red'}" style="width: 64px; height: 64px; flex-shrink: 0;">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          </div>
          <div class="flex-1">
            <div class="flex justify-between items-start">
              <div>
                <h4>${dentist.first_name} ${dentist.last_name}</h4>
                <p class="text-small" style="color: var(--primary);">${dentist.specialty || 'ทันตแพทย์ทั่วไป'}</p>
              </div>
              <span class="badge ${dentist.is_active ? 'badge-approved' : 'badge-cancelled'}">
                ${dentist.is_active ? 'ใช้งาน' : 'ปิดใช้งาน'}
              </span>
            </div>
            <p class="text-small text-muted mt-2">${dentist.bio || 'ไม่มีข้อมูลเพิ่มเติม'}</p>
            <div class="flex gap-2 mt-4">
              ${dentist.phone ? `<span class="text-small text-muted">${getIcon('phone', 14)} ${dentist.phone}</span>` : ''}
              ${dentist.email ? `<span class="text-small text-muted">${getIcon('mail', 14)} ${dentist.email}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="flex gap-2 mt-4" style="border-top: 1px solid var(--gray-200); padding-top: var(--spacing-4);">
          <button class="btn btn-sm btn-secondary" onclick="editDentist(${dentist.id})">
            ${getIcon('pencil', 16)} แก้ไข
          </button>
          <button class="btn btn-sm ${dentist.is_active ? 'btn-danger' : 'btn-success'}" 
                  onclick="toggleDentist(${dentist.id}, ${dentist.is_active})">
            ${dentist.is_active ? getIcon('x-circle', 16) + ' ปิดใช้งาน' : getIcon('check-circle', 16) + ' เปิดใช้งาน'}
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

// Open modal for add/edit
function openModal(dentist = null) {
    editingDentistId = dentist ? dentist.id : null;

    document.getElementById('modal-title').textContent = dentist ? 'แก้ไขข้อมูลทันตแพทย์' : 'เพิ่มทันตแพทย์';
    document.getElementById('dentist-id').value = dentist ? dentist.id : '';
    document.getElementById('dentist-firstname').value = dentist ? dentist.first_name : '';
    document.getElementById('dentist-lastname').value = dentist ? dentist.last_name : '';
    document.getElementById('dentist-specialty').value = dentist ? dentist.specialty || '' : '';
    document.getElementById('dentist-phone').value = dentist ? dentist.phone || '' : '';
    document.getElementById('dentist-email').value = dentist ? dentist.email || '' : '';
    document.getElementById('dentist-bio').value = dentist ? dentist.bio || '' : '';

    document.getElementById('modal-overlay').classList.add('active');
}

// Close modal
function closeModal() {
    document.getElementById('modal-overlay').classList.remove('active');
    document.getElementById('dentist-form').reset();
    editingDentistId = null;
}

// Edit dentist
async function editDentist(id) {
    try {
        const dentist = await api.dentists.getById(id);
        openModal(dentist);
    } catch (error) {
        console.error('Error loading dentist:', error);
        showAlert('ไม่สามารถโหลดข้อมูลทันตแพทย์ได้', 'error');
    }
}

// Save dentist (create or update)
async function saveDentist() {
    const data = {
        first_name: document.getElementById('dentist-firstname').value.trim(),
        last_name: document.getElementById('dentist-lastname').value.trim(),
        specialty: document.getElementById('dentist-specialty').value.trim(),
        phone: document.getElementById('dentist-phone').value.trim(),
        email: document.getElementById('dentist-email').value.trim(),
        bio: document.getElementById('dentist-bio').value.trim()
    };

    if (!data.first_name || !data.last_name) {
        showAlert('กรุณากรอกชื่อและนามสกุล', 'warning');
        return;
    }

    try {
        if (editingDentistId) {
            await api.dentists.update(editingDentistId, data);
            showAlert('แก้ไขข้อมูลทันตแพทย์สำเร็จ', 'success');
        } else {
            await api.dentists.create(data);
            showAlert('เพิ่มทันตแพทย์สำเร็จ', 'success');
        }

        closeModal();
        loadDentists();
    } catch (error) {
        console.error('Error saving dentist:', error);
        showAlert(error.message || 'เกิดข้อผิดพลาดในการบันทึก', 'error');
    }
}

// Toggle dentist active status
async function toggleDentist(id, isActive) {
    const action = isActive ? 'ปิดใช้งาน' : 'เปิดใช้งาน';

    if (!confirm(`ต้องการ${action}ทันตแพทย์นี้หรือไม่?`)) {
        return;
    }

    try {
        await api.dentists.update(id, { is_active: isActive ? 0 : 1 });
        showAlert(`${action}ทันตแพทย์สำเร็จ`, 'success');
        loadDentists();
    } catch (error) {
        console.error('Error toggling dentist:', error);
        showAlert(error.message || 'เกิดข้อผิดพลาด', 'error');
    }
}

// Close modal when clicking outside
document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') {
        closeModal();
    }
});
