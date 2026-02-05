// Current editing service
let editingServiceId = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadServices();
});

// Load all services
async function loadServices() {
    try {
        const services = await api.services.getAll(true); // Include inactive
        renderServicesTable(services);
    } catch (error) {
        console.error('Error loading services:', error);
        showAlert('ไม่สามารถโหลดข้อมูลบริการได้', 'error');
    }
}

// Render services table
function renderServicesTable(services) {
    const tbody = document.getElementById('services-table');

    if (!services || services.length === 0) {
        tbody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center p-6">
          <p class="text-muted">ยังไม่มีบริการ</p>
        </td>
      </tr>
    `;
        return;
    }

    tbody.innerHTML = services.map(service => `
    <tr>
      <td>
        <div class="flex items-center gap-3">
          <div class="stat-icon blue" style="width: 36px; height: 36px;">
            ${getIcon(service.icon || 'stethoscope', 18)}
          </div>
          <span class="font-medium">${service.name}</span>
        </div>
      </td>
      <td>
        <span class="text-muted">${service.description || '-'}</span>
      </td>
      <td>${service.duration_minutes} นาที</td>
      <td class="font-medium">${formatPrice(service.price)}</td>
      <td>
        <span class="badge ${service.is_active ? 'badge-approved' : 'badge-cancelled'}">
          ${service.is_active ? 'เปิดใช้' : 'ปิดใช้'}
        </span>
      </td>
      <td>
        <div class="flex gap-2">
          <button class="btn btn-sm btn-secondary" onclick="editService(${service.id})">
            ${getIcon('pencil', 16)}
          </button>
          <button class="btn btn-sm ${service.is_active ? 'btn-danger' : 'btn-success'}" 
                  onclick="toggleService(${service.id}, ${service.is_active})">
            ${service.is_active ? getIcon('x-circle', 16) : getIcon('check-circle', 16)}
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

// Open modal for add/edit
function openModal(service = null) {
    editingServiceId = service ? service.id : null;

    document.getElementById('modal-title').textContent = service ? 'แก้ไขบริการ' : 'เพิ่มบริการ';
    document.getElementById('service-id').value = service ? service.id : '';
    document.getElementById('service-name').value = service ? service.name : '';
    document.getElementById('service-description').value = service ? service.description || '' : '';
    document.getElementById('service-duration').value = service ? service.duration_minutes : 30;
    document.getElementById('service-price').value = service ? service.price : '';

    document.getElementById('modal-overlay').classList.add('active');
}

// Close modal
function closeModal() {
    document.getElementById('modal-overlay').classList.remove('active');
    document.getElementById('service-form').reset();
    editingServiceId = null;
}

// Edit service
async function editService(id) {
    try {
        const service = await api.services.getById(id);
        openModal(service);
    } catch (error) {
        console.error('Error loading service:', error);
        showAlert('ไม่สามารถโหลดข้อมูลบริการได้', 'error');
    }
}

// Save service (create or update)
async function saveService() {
    const data = {
        name: document.getElementById('service-name').value.trim(),
        description: document.getElementById('service-description').value.trim(),
        duration_minutes: parseInt(document.getElementById('service-duration').value),
        price: parseFloat(document.getElementById('service-price').value)
    };

    if (!data.name || !data.price) {
        showAlert('กรุณากรอกข้อมูลให้ครบถ้วน', 'warning');
        return;
    }

    try {
        if (editingServiceId) {
            await api.services.update(editingServiceId, data);
            showAlert('แก้ไขบริการสำเร็จ', 'success');
        } else {
            await api.services.create(data);
            showAlert('เพิ่มบริการสำเร็จ', 'success');
        }

        closeModal();
        loadServices();
    } catch (error) {
        console.error('Error saving service:', error);
        showAlert(error.message || 'เกิดข้อผิดพลาดในการบันทึก', 'error');
    }
}

// Toggle service active status
async function toggleService(id, isActive) {
    const action = isActive ? 'ปิดใช้งาน' : 'เปิดใช้งาน';

    if (!confirm(`ต้องการ${action}บริการนี้หรือไม่?`)) {
        return;
    }

    try {
        await api.services.update(id, { is_active: isActive ? 0 : 1 });
        showAlert(`${action}บริการสำเร็จ`, 'success');
        loadServices();
    } catch (error) {
        console.error('Error toggling service:', error);
        showAlert(error.message || 'เกิดข้อผิดพลาด', 'error');
    }
}

// Close modal when clicking outside
document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') {
        closeModal();
    }
});
