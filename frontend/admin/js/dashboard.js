// Chart instance
let trendsChart = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();
    setupEventListeners();
    updateCurrentDate();
});

// Setup event listeners
function setupEventListeners() {
    document.getElementById('trend-period').addEventListener('change', (e) => {
        loadTrends(parseInt(e.target.value));
    });
}

// Update current date display
function updateCurrentDate() {
    const today = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('current-date').textContent = today.toLocaleDateString('th-TH', options);
}

// Load all dashboard data
async function loadDashboard() {
    try {
        await Promise.all([
            loadStats(),
            loadTrends(7),
            loadTodayAppointments()
        ]);
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Load statistics
async function loadStats() {
    try {
        const stats = await api.dashboard.getStats();

        document.getElementById('stat-today').textContent = stats.today;
        document.getElementById('stat-pending').textContent = stats.pending;
        document.getElementById('stat-approved').textContent = stats.approved;
        document.getElementById('stat-total').textContent = stats.total;
        document.getElementById('stat-patients').textContent = stats.patients;
        document.getElementById('stat-dentists').textContent = stats.dentists;
        document.getElementById('stat-services').textContent = stats.services;
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load trends chart
async function loadTrends(days) {
    try {
        const trends = await api.dashboard.getTrends(days);
        renderTrendsChart(trends, days);
    } catch (error) {
        console.error('Error loading trends:', error);
    }
}

// Render trends chart
// Render trends chart
function renderTrendsChart(trends, days) {
    const ctx = document.getElementById('trends-chart').getContext('2d');

    // Create gradient
    const gradientTotal = ctx.createLinearGradient(0, 0, 0, 400);
    gradientTotal.addColorStop(0, 'rgba(74, 144, 164, 0.5)');
    gradientTotal.addColorStop(1, 'rgba(74, 144, 164, 0.0)');

    const gradientApproved = ctx.createLinearGradient(0, 0, 0, 400);
    gradientApproved.addColorStop(0, 'rgba(127, 176, 105, 0.5)');
    gradientApproved.addColorStop(1, 'rgba(127, 176, 105, 0.0)');

    // Generate labels for all days
    const labels = [];
    const dataMap = {};

    // Create a map of existing data
    trends.forEach(t => {
        dataMap[t.date] = t;
    });

    // Generate all dates
    for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        labels.push(date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }));

        if (!dataMap[dateStr]) {
            dataMap[dateStr] = { total: 0, pending: 0, approved: 0, cancelled: 0 };
        }
    }

    // Get ordered data
    const orderedDates = [];
    for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        orderedDates.push(date.toISOString().split('T')[0]);
    }

    const totalData = orderedDates.map(d => dataMap[d]?.total || 0);
    const approvedData = orderedDates.map(d => dataMap[d]?.approved || 0);
    const pendingData = orderedDates.map(d => dataMap[d]?.pending || 0);

    // Destroy existing chart
    if (trendsChart) {
        trendsChart.destroy();
    }

    // Chart.js defaults
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = '#64748B';

    // Create new chart
    trendsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'ทั้งหมด',
                    data: totalData,
                    borderColor: '#4A90A4',
                    backgroundColor: gradientTotal,
                    borderWidth: 3,
                    pointBackgroundColor: '#ffffff',
                    pointBorderColor: '#4A90A4',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'ยืนยันแล้ว',
                    data: approvedData,
                    borderColor: '#7FB069',
                    backgroundColor: gradientApproved,
                    borderWidth: 3,
                    pointBackgroundColor: '#ffffff',
                    pointBorderColor: '#7FB069',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'รอยืนยัน',
                    data: pendingData,
                    borderColor: '#F59E0B',
                    borderWidth: 3,
                    backgroundColor: 'transparent',
                    pointBackgroundColor: '#ffffff',
                    pointBorderColor: '#F59E0B',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    borderDash: [5, 5],
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    position: 'top',
                    align: 'end',
                    labels: {
                        usePointStyle: true,
                        boxWidth: 8,
                        padding: 20
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    titleColor: '#1E293B',
                    bodyColor: '#475569',
                    borderColor: '#E2E8F0',
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: true,
                    boxPadding: 4,
                    callbacks: {
                        labelColor: function (context) {
                            return {
                                borderColor: context.dataset.borderColor,
                                backgroundColor: context.dataset.borderColor,
                                borderWidth: 0,
                                borderRadius: 4
                            };
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: '#F1F5F9',
                        drawBorder: false,
                    },
                    ticks: {
                        stepSize: 1,
                        padding: 10
                    },
                    border: {
                        display: false
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    border: {
                        display: false
                    }
                }
            }
        }
    });
}

// Load today's appointments
async function loadTodayAppointments() {
    const container = document.getElementById('today-appointments');

    try {
        const appointments = await api.dashboard.getToday();
        renderTodayAppointments(appointments);
    } catch (error) {
        console.error('Error loading today appointments:', error);
        container.innerHTML = '<p class="text-muted text-center">ไม่สามารถโหลดข้อมูลได้</p>';
    }
}

// Render today's appointments
function renderTodayAppointments(appointments) {
    const container = document.getElementById('today-appointments');

    if (!appointments || appointments.length === 0) {
        container.innerHTML = `
      <div class="empty-state" style="padding: var(--spacing-6);">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" x2="16" y1="2" y2="6"></line><line x1="8" x2="8" y1="2" y2="6"></line><line x1="3" x2="21" y1="10" y2="10"></line></svg>
        <p>ไม่มีนัดหมายสำหรับวันนี้</p>
      </div>
    `;
        return;
    }

    container.innerHTML = `
    <div style="max-height: 300px; overflow-y: auto;">
      ${appointments.map(a => `
        <div class="flex items-center justify-between p-4" style="border-bottom: 1px solid var(--gray-200);">
          <div class="flex items-center gap-4">
            <div class="stat-icon ${a.status === 'approved' ? 'green' : 'yellow'}" style="width: 40px; height: 40px;">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
            </div>
            <div>
              <p class="font-medium">${a.patient_first_name} ${a.patient_last_name}</p>
              <p class="text-small text-muted">${a.service_name}</p>
            </div>
          </div>
          <div class="text-right">
            <p class="font-medium">${formatTime(a.appointment_time)} น.</p>
            <span class="badge ${getStatusBadgeClass(a.status)}">${getStatusText(a.status)}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
