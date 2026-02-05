// Booking State
let bookingState = {
    currentStep: 1,
    selectedService: null,
    selectedDentist: null,
    selectedDate: null,
    selectedTime: null,
    patientInfo: null
};

// Current calendar state
let calendarState = {
    year: new Date().getFullYear(),
    month: new Date().getMonth()
};

// Thai month names
const thaiMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

const thaiDays = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadServices();
    loadDentists();
    initWizard();
});

// Load services for display and booking
async function loadServices() {
    try {
        const services = await api.services.getAll();
        renderServicesSection(services);
        renderBookingServices(services);
    } catch (error) {
        console.error('Error loading services:', error);
        showAlert('ไม่สามารถโหลดรายการบริการได้', 'error');
    }
}

// Load dentists for display and booking
async function loadDentists() {
    try {
        const dentists = await api.dentists.getAll();
        renderDentistsSection(dentists);
        renderBookingDentists(dentists);
    } catch (error) {
        console.error('Error loading dentists:', error);
        showAlert('ไม่สามารถโหลดข้อมูลทันตแพทย์ได้', 'error');
    }
}

// Render services section
function renderServicesSection(services) {
    const container = document.getElementById('services-list');
    if (services.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">ไม่มีบริการที่พร้อมให้บริการ</p>';
        return;
    }

    container.innerHTML = services.map(service => `
    <div class="card">
      <div class="card-body text-center">
        <div class="stat-icon blue" style="margin: 0 auto var(--spacing-4);">
          ${getIcon(service.icon || 'stethoscope', 24)}
        </div>
        <h4>${service.name}</h4>
        <p class="text-small text-muted">${service.description || ''}</p>
        <p class="font-bold" style="color: var(--secondary); font-size: var(--font-size-lg);">
          ${formatPrice(service.price)}
        </p>
        <p class="text-small text-muted">${service.duration_minutes} นาที</p>
      </div>
    </div>
  `).join('');
}

// Render dentists section
function renderDentistsSection(dentists) {
    const container = document.getElementById('dentists-list');
    if (dentists.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">ไม่มีข้อมูลทันตแพทย์</p>';
        return;
    }

    container.innerHTML = dentists.map(dentist => `
    <div class="card">
      <div class="card-body flex gap-4">
        <div class="stat-icon green" style="width: 80px; height: 80px; flex-shrink: 0;">
          ${getIcon('user', 40)}
        </div>
        <div>
          <h4>${dentist.first_name} ${dentist.last_name}</h4>
          <p class="text-small" style="color: var(--primary); margin-bottom: var(--spacing-2);">
            ${dentist.specialty || 'ทันตแพทย์ทั่วไป'}
          </p>
          <p class="text-small text-muted">${dentist.bio || ''}</p>
        </div>
      </div>
    </div>
  `).join('');
}

// Render services for booking wizard
function renderBookingServices(services) {
    const container = document.getElementById('booking-services');
    container.innerHTML = services.map(service => `
    <div class="selection-card" data-id="${service.id}" onclick="selectService(${service.id}, this)">
      <div class="selection-card-icon">
        ${getIcon(service.icon || 'stethoscope', 24)}
      </div>
      <h4>${service.name}</h4>
      <p>${service.description || ''}</p>
      <p class="price">${formatPrice(service.price)}</p>
      <p class="text-small text-muted">${service.duration_minutes} นาที</p>
    </div>
  `).join('');
}

// Render dentists for booking wizard
function renderBookingDentists(dentists) {
    const container = document.getElementById('booking-dentists');
    container.innerHTML = dentists.map(dentist => `
    <div class="selection-card" data-id="${dentist.id}" onclick="selectDentist(${dentist.id}, this)">
      <div class="selection-card-icon">
        ${getIcon('user', 24)}
      </div>
      <h4>${dentist.first_name} ${dentist.last_name}</h4>
      <p>${dentist.specialty || 'ทันตแพทย์ทั่วไป'}</p>
    </div>
  `).join('');
}

// Select service
function selectService(serviceId, element) {
    // Remove previous selection
    document.querySelectorAll('#booking-services .selection-card').forEach(card => {
        card.classList.remove('selected');
    });

    // Add selection to clicked card
    element.classList.add('selected');

    // Store selected service
    bookingState.selectedService = serviceId;

    // Enable next button
    updateWizardButtons();
}

// Select dentist
function selectDentist(dentistId, element) {
    // Remove previous selection
    document.querySelectorAll('#booking-dentists .selection-card').forEach(card => {
        card.classList.remove('selected');
    });

    // Add selection to clicked card
    element.classList.add('selected');

    // Store selected dentist
    bookingState.selectedDentist = dentistId;

    // Reset date and time when changing dentist
    bookingState.selectedDate = null;
    bookingState.selectedTime = null;

    // Enable next button
    updateWizardButtons();
}

// Initialize wizard
function initWizard() {
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');

    prevBtn.addEventListener('click', prevStep);
    nextBtn.addEventListener('click', nextStep);

    // Calendar navigation
    document.getElementById('prev-month').addEventListener('click', () => {
        calendarState.month--;
        if (calendarState.month < 0) {
            calendarState.month = 11;
            calendarState.year--;
        }
        renderCalendar();
    });

    document.getElementById('next-month').addEventListener('click', () => {
        calendarState.month++;
        if (calendarState.month > 11) {
            calendarState.month = 0;
            calendarState.year++;
        }
        renderCalendar();
    });

    renderCalendar();
}

// Go to previous step
function prevStep() {
    if (bookingState.currentStep > 1) {
        bookingState.currentStep--;
        showStep(bookingState.currentStep);
    }
}

// Go to next step
async function nextStep() {
    if (bookingState.currentStep === 4) {
        // Submit booking
        await submitBooking();
    } else if (canProceed()) {
        bookingState.currentStep++;
        showStep(bookingState.currentStep);

        // Load time slots when entering step 3
        if (bookingState.currentStep === 3 && bookingState.selectedDate) {
            loadTimeSlots(bookingState.selectedDate);
        }

        // Render summary when entering step 4
        if (bookingState.currentStep === 4) {
            renderBookingSummary();
        }
    }
}

// Check if can proceed to next step
function canProceed() {
    switch (bookingState.currentStep) {
        case 1: return bookingState.selectedService !== null;
        case 2: return bookingState.selectedDentist !== null;
        case 3: return bookingState.selectedDate !== null && bookingState.selectedTime !== null;
        case 4: return validatePatientForm();
        default: return false;
    }
}

// Validate patient form
function validatePatientForm() {
    const firstname = document.getElementById('patient-firstname').value.trim();
    const lastname = document.getElementById('patient-lastname').value.trim();
    const phone = document.getElementById('patient-phone').value.trim();

    return firstname && lastname && phone;
}

// Show specific step
function showStep(step) {
    // Hide all steps
    document.querySelectorAll('.wizard-step-content').forEach(el => {
        el.classList.add('hidden');
    });

    // Show current step
    document.getElementById(`step-${step}`).classList.remove('hidden');

    // Update step indicators
    for (let i = 1; i <= 4; i++) {
        const indicator = document.getElementById(`step-indicator-${i}`);
        indicator.classList.remove('active', 'completed');

        if (i < step) {
            indicator.classList.add('completed');
        } else if (i === step) {
            indicator.classList.add('active');
        }
    }

    updateWizardButtons();
}

// Update wizard buttons state
function updateWizardButtons() {
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');

    prevBtn.disabled = bookingState.currentStep === 1;
    nextBtn.disabled = !canProceed();

    if (bookingState.currentStep === 4) {
        nextBtn.innerHTML = 'ยืนยันการนัดหมาย';
    } else {
        nextBtn.innerHTML = `ถัดไป <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>`;
    }

    // Add form validation listener
    if (bookingState.currentStep === 4) {
        const form = document.getElementById('booking-form');
        form.querySelectorAll('input').forEach(input => {
            input.addEventListener('input', updateWizardButtons);
        });
    }
}

// Render calendar
function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const monthLabel = document.getElementById('current-month');

    // Update month label
    monthLabel.textContent = `${thaiMonths[calendarState.month]} ${calendarState.year + 543}`;

    // Get first day of month and total days
    const firstDay = new Date(calendarState.year, calendarState.month, 1).getDay();
    const daysInMonth = new Date(calendarState.year, calendarState.month + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let html = '';

    // Day names
    thaiDays.forEach(day => {
        html += `<div class="date-picker-day-name">${day}</div>`;
    });

    // Empty cells for days before first day of month
    for (let i = 0; i < firstDay; i++) {
        html += `<div class="date-picker-day other-month"></div>`;
    }

    // Days of month
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(calendarState.year, calendarState.month, day);
        const dateStr = date.toISOString().split('T')[0];
        const dayOfWeek = date.getDay();

        const isToday = date.getTime() === today.getTime();
        const isPast = date < today;
        const isSunday = dayOfWeek === 0;
        const isDisabled = isPast || isSunday;
        const isSelected = bookingState.selectedDate === dateStr;

        let classes = 'date-picker-day';
        if (isToday) classes += ' today';
        if (isDisabled) classes += ' disabled';
        if (isSelected) classes += ' selected';

        html += `<div class="${classes}" ${!isDisabled ? `onclick="selectDate('${dateStr}')"` : ''}>${day}</div>`;
    }

    grid.innerHTML = html;
}

// Select date
async function selectDate(dateStr) {
    bookingState.selectedDate = dateStr;
    bookingState.selectedTime = null;

    renderCalendar();
    await loadTimeSlots(dateStr);
    updateWizardButtons();
}

// Load time slots
async function loadTimeSlots(date) {
    const container = document.getElementById('time-slots');
    container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

    try {
        const result = await api.appointments.getAvailableSlots(date, bookingState.selectedDentist);
        renderTimeSlots(result.available_slots);
    } catch (error) {
        console.error('Error loading time slots:', error);
        container.innerHTML = '<p class="text-muted">ไม่สามารถโหลดเวลาว่างได้</p>';
    }
}

// Render time slots
function renderTimeSlots(slots) {
    const container = document.getElementById('time-slots');

    if (!slots || slots.length === 0) {
        container.innerHTML = '<p class="text-muted">ไม่มีเวลาว่างในวันที่เลือก</p>';
        return;
    }

    container.innerHTML = slots.map(slot => `
    <div class="time-slot ${bookingState.selectedTime === slot ? 'selected' : ''}" 
         onclick="selectTime('${slot}', this)">
      ${slot}
    </div>
  `).join('');
}

// Select time
function selectTime(time, element) {
    // Remove previous selection
    document.querySelectorAll('.time-slot').forEach(slot => {
        slot.classList.remove('selected');
    });

    // Add selection
    element.classList.add('selected');
    bookingState.selectedTime = time;

    updateWizardButtons();
}

// Render booking summary
async function renderBookingSummary() {
    const container = document.getElementById('booking-summary');

    try {
        const [services, dentists] = await Promise.all([
            api.services.getAll(),
            api.dentists.getAll()
        ]);

        const service = services.find(s => s.id === bookingState.selectedService);
        const dentist = dentists.find(d => d.id === bookingState.selectedDentist);

        container.innerHTML = `
      <div class="flex justify-between mb-4">
        <span class="text-muted">บริการ:</span>
        <span class="font-medium">${service.name}</span>
      </div>
      <div class="flex justify-between mb-4">
        <span class="text-muted">ทันตแพทย์:</span>
        <span class="font-medium">${dentist.first_name} ${dentist.last_name}</span>
      </div>
      <div class="flex justify-between mb-4">
        <span class="text-muted">วันที่:</span>
        <span class="font-medium">${formatDate(bookingState.selectedDate)}</span>
      </div>
      <div class="flex justify-between mb-4">
        <span class="text-muted">เวลา:</span>
        <span class="font-medium">${bookingState.selectedTime} น.</span>
      </div>
      <div class="flex justify-between mb-4">
        <span class="text-muted">ระยะเวลา:</span>
        <span class="font-medium">${service.duration_minutes} นาที</span>
      </div>
      <hr style="border: none; border-top: 1px solid var(--gray-200); margin: var(--spacing-4) 0;">
      <div class="flex justify-between">
        <span class="font-medium">ราคา:</span>
        <span class="font-bold" style="color: var(--secondary); font-size: var(--font-size-xl);">
          ${formatPrice(service.price)}
        </span>
      </div>
    `;
    } catch (error) {
        console.error('Error rendering summary:', error);
        container.innerHTML = '<p class="text-muted">ไม่สามารถโหลดข้อมูลสรุปได้</p>';
    }
}

// Submit booking
async function submitBooking() {
    const nextBtn = document.getElementById('next-btn');
    nextBtn.disabled = true;
    nextBtn.innerHTML = '<div class="spinner" style="width: 20px; height: 20px;"></div> กำลังจอง...';

    try {
        const bookingData = {
            patient_first_name: document.getElementById('patient-firstname').value.trim(),
            patient_last_name: document.getElementById('patient-lastname').value.trim(),
            patient_phone: document.getElementById('patient-phone').value.trim(),
            patient_email: document.getElementById('patient-email').value.trim(),
            dentist_id: bookingState.selectedDentist,
            service_id: bookingState.selectedService,
            appointment_date: bookingState.selectedDate,
            appointment_time: bookingState.selectedTime,
            notes: document.getElementById('patient-notes').value.trim()
        };

        const result = await api.appointments.create(bookingData);

        // Show success
        showSuccessStep(result.appointment);

    } catch (error) {
        console.error('Booking error:', error);
        showAlert(error.message || 'เกิดข้อผิดพลาดในการจอง กรุณาลองใหม่อีกครั้ง', 'error');
        nextBtn.disabled = false;
        nextBtn.innerHTML = 'ยืนยันการนัดหมาย';
    }
}

// Show success step
function showSuccessStep(appointment) {
    // Hide wizard footer
    document.getElementById('wizard-footer').classList.add('hidden');

    // Hide step indicators
    document.querySelectorAll('.wizard-step').forEach(step => {
        step.classList.add('completed');
    });

    // Show success content
    document.querySelectorAll('.wizard-step-content').forEach(el => {
        el.classList.add('hidden');
    });
    document.getElementById('step-success').classList.remove('hidden');

    // Render success details
    const detailsContainer = document.getElementById('success-details');
    detailsContainer.innerHTML = `
    <div class="card" style="max-width: 400px; margin: 0 auto; text-align: left;">
      <div class="card-body">
        <div class="flex justify-between mb-4">
          <span class="text-muted">รหัสนัดหมาย:</span>
          <span class="font-bold">#${String(appointment.id).padStart(6, '0')}</span>
        </div>
        <div class="flex justify-between mb-4">
          <span class="text-muted">บริการ:</span>
          <span class="font-medium">${appointment.service_name}</span>
        </div>
        <div class="flex justify-between mb-4">
          <span class="text-muted">ทันตแพทย์:</span>
          <span class="font-medium">${appointment.dentist_first_name} ${appointment.dentist_last_name}</span>
        </div>
        <div class="flex justify-between mb-4">
          <span class="text-muted">วันที่:</span>
          <span class="font-medium">${formatDate(appointment.appointment_date)}</span>
        </div>
        <div class="flex justify-between mb-4">
          <span class="text-muted">เวลา:</span>
          <span class="font-medium">${appointment.appointment_time} น.</span>
        </div>
        <div class="flex justify-between">
          <span class="text-muted">สถานะ:</span>
          <span class="badge badge-pending">รอยืนยัน</span>
        </div>
      </div>
    </div>
  `;

    // Store phone for history lookup
    localStorage.setItem('lastBookingPhone', document.getElementById('patient-phone').value.trim());
}

// Reset booking
function resetBooking() {
    bookingState = {
        currentStep: 1,
        selectedService: null,
        selectedDentist: null,
        selectedDate: null,
        selectedTime: null,
        patientInfo: null
    };

    // Reset calendar
    calendarState = {
        year: new Date().getFullYear(),
        month: new Date().getMonth()
    };

    // Reset form
    document.getElementById('booking-form').reset();

    // Clear selections
    document.querySelectorAll('.selection-card.selected').forEach(card => {
        card.classList.remove('selected');
    });

    // Show wizard footer
    document.getElementById('wizard-footer').classList.remove('hidden');

    // Go to step 1
    showStep(1);
    renderCalendar();
}
