// Initialize Theme Immediately to prevent FOUC
(function() {
    const savedTheme = localStorage.getItem('labtrack_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
})();

const DataService = {
    getStorageKey(key) {
        const session = JSON.parse(localStorage.getItem('labtrack_session'));
        const publicCollege = localStorage.getItem('selected_public_college');
        const collegeId = session ? session.collegeId : (publicCollege || 'NONE');
        return `${key}_${collegeId}`;
    },

    initSystemData() {
        let colleges = localStorage.getItem('labtrack_colleges');
        if (!colleges) {
            colleges = [
                { id: 'COLLEGE_DEMO', name: 'JNTU University' },
                { id: 'COLLEGE_ENG', name: 'Gokaraju Rangaraju' },
                { id: 'COLLEGE_MED', name: 'VNR College' }
            ];
            localStorage.setItem('labtrack_colleges', JSON.stringify(colleges));
        }

        let users = localStorage.getItem('labtrack_users');
        if (!users) {
            users = [
                { email: 'admin@demo.edu', password: 'admin123', name: 'System Admin', role: 'admin', collegeId: 'COLLEGE_DEMO' }
            ];
            localStorage.setItem('labtrack_users', JSON.stringify(users));
        }
    },

    getColleges() {
        return JSON.parse(localStorage.getItem('labtrack_colleges') || '[]');
    },

    init() {
        const eqKey = this.getStorageKey('lab_equipment');
        const brKey = this.getStorageKey('borrow_requests');
        const mlKey = this.getStorageKey('maintenance_log');
        const alKey = this.getStorageKey('activity_log');

        if (!localStorage.getItem(eqKey)) {
            const initialData = [
                { id: 'EQ001', name: 'Digital Oscilloscope', category: 'Electronics', serial: 'OSC-7821', quantity: 5, status: 'Available', location: 'Lab A-101', purchaseDate: '2023-05-15', condition: 'Good' },
                { id: 'EQ002', name: 'High-Precision Multimeter', category: 'Electronics', serial: 'MUL-1022', quantity: 12, status: 'Borrowed', location: 'Lab A-101', purchaseDate: '2023-06-20', condition: 'New' },
                { id: 'EQ003', name: 'Centrifuge Machine', category: 'Biology', serial: 'CEN-4412', quantity: 3, status: 'Maintenance', location: 'Lab B-205', purchaseDate: '2022-11-10', condition: 'Repairing' },
                { id: 'EQ004', name: 'Microscope AX-500', category: 'Biology', serial: 'MIC-9901', quantity: 8, status: 'Available', location: 'Lab B-205', purchaseDate: '2023-01-22', condition: 'Good' },
                { id: 'EQ005', name: '3D Printer Pro', category: 'Mechanical', serial: '3DP-1123', quantity: 2, status: 'Available', location: 'Innovation Hub', purchaseDate: '2024-02-14', condition: 'New' }
            ];
            localStorage.setItem(eqKey, JSON.stringify(initialData));
        }

        if (!localStorage.getItem(brKey)) {
            const initialBorrows = [
                { id: 'BR001', studentName: 'Saketh', rollNumber: '24241a05nw', equipmentName: 'Digital Oscilloscope', borrowDate: '2024-04-20', returnDate: '2024-04-27', status: 'Approved' },
                { id: 'BR002', studentName: 'Pavan', rollNumber: '24241a05nv', equipmentName: 'High-Precision Multimeter', borrowDate: '2024-04-25', returnDate: '2024-05-02', status: 'Pending' }
            ];
            localStorage.setItem(brKey, JSON.stringify(initialBorrows));
        }

        if (!localStorage.getItem(mlKey)) {
            const initialLogs = [
                { id: 'ML001', equipmentName: 'Centrifuge Machine', issue: 'Unbalanced rotor', reportedDate: '2024-04-15', technician: 'Robert Brown', resolvedDate: '', status: 'In Progress', cost: 120 }
            ];
            localStorage.setItem(mlKey, JSON.stringify(initialLogs));
        }

        if (!localStorage.getItem(alKey)) {
            const initialActivity = [
                { type: 'add', message: 'New Microscope AX-500 added to inventory', date: '2024-04-25' },
                { type: 'borrow', message: 'Saketh borrowed Digital Oscilloscope', date: '2024-04-20' },
                { type: 'maintenance', message: 'Centrifuge Machine sent for repair', date: '2024-04-15' }
            ];
            localStorage.setItem(alKey, JSON.stringify(initialActivity));
        }
    },

    getEquipment() { return JSON.parse(localStorage.getItem(this.getStorageKey('lab_equipment'))) || []; },
    getBorrows() { return JSON.parse(localStorage.getItem(this.getStorageKey('borrow_requests'))) || []; },
    getMaintenance() { return JSON.parse(localStorage.getItem(this.getStorageKey('maintenance_log'))) || []; },
    getActivity() { return JSON.parse(localStorage.getItem(this.getStorageKey('activity_log'))) || []; },

    saveEquipment(data) { localStorage.setItem(this.getStorageKey('lab_equipment'), JSON.stringify(data)); },
    saveBorrows(data) { localStorage.setItem(this.getStorageKey('borrow_requests'), JSON.stringify(data)); },
    saveMaintenance(data) { localStorage.setItem(this.getStorageKey('maintenance_log'), JSON.stringify(data)); },
    addActivity(type, message) {
        const logs = this.getActivity();
        logs.unshift({ type, message, date: new Date().toISOString().split('T')[0] });
        localStorage.setItem(this.getStorageKey('activity_log'), JSON.stringify(logs.slice(0, 10)));
    }
};

// UI Controller
const App = {
    currentView: 'dashboard',
    editingId: null,
    currentUser: null,

    init() {
        DataService.initSystemData();
        this.populateCollegeDropdown();

        const session = localStorage.getItem('labtrack_session');
        
        if (session) {
            this.currentUser = JSON.parse(session);
        } else {
            const publicCollege = localStorage.getItem('selected_public_college');
            
            // If on dashboard and no college selected, redirect to home
            if (!publicCollege && window.location.pathname.includes('dashboard.html')) {
                window.location.href = 'index.html';
                return;
            }

            // Default Public View (Student)
            this.currentUser = {
                role: 'student',
                collegeId: publicCollege || 'NONE',
                name: 'Public View'
            };
        }

        this.renderAuthUI();

        if (this.currentUser.role === 'student') {
            document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
            // Remove Actions column from equipment table HTML if student
            const eqTableHeaders = document.querySelector('#equipment-view thead tr');
            if (eqTableHeaders && eqTableHeaders.children.length === 7) {
                eqTableHeaders.children[6].style.display = 'none';
            }
        }

        DataService.init();
        this.setupEventListeners();
        
        if (this.currentUser.role === 'student') {
            this.renderView('equipment');
        } else {
            this.renderView('dashboard');
        }
        
        this.updateStats();
    },

    populateCollegeDropdown() {
        const select = document.getElementById('publicCollegeSelect');
        if (!select) return;
        
        const colleges = DataService.getColleges();
        select.innerHTML = '<option value="">-- Choose a College --</option>';
        colleges.forEach(col => {
            select.innerHTML += `<option value="${col.id}">${col.name}</option>`;
        });
    },

    renderAuthUI() {
        const container = document.getElementById('authContainer');
        if (!container) return;

        if (this.currentUser.role === 'admin') {
            container.innerHTML = `
                <div style="text-align: right;">
                    <div style="font-weight: 600;">${this.currentUser.name}</div>
                    <div style="font-size: 0.8rem; color: var(--text-muted);">Administrator</div>
                </div>
                <button class="btn btn-secondary" onclick="App.logout()">
                    <i class="fas fa-sign-out-alt"></i>
                    <span>Logout</span>
                </button>
            `;
        } else {
            container.innerHTML = `
                <div style="text-align: right;">
                    <div style="font-weight: 600;">${this.currentUser.name}</div>
                    <div style="font-size: 0.8rem; color: var(--text-muted);">Read-Only</div>
                </div>
                <button class="btn btn-primary" onclick="window.location.href='login.html'">
                    <i class="fas fa-user-shield"></i>
                    <span>Admin Login</span>
                </button>
            `;
        }
    },

    logout() {
        localStorage.removeItem('labtrack_session');
        window.location.href = 'index.html'; // Go to landing page
    },

    setupEventListeners() {
        document.querySelectorAll('.sub-nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const view = e.currentTarget.dataset.view;
                this.renderView(view);
            });
        });

        const searchInput = document.getElementById('equipmentSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.filterEquipment(e.target.value));
        }

        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.addEventListener('change', (e) => this.filterEquipment(null, e.target.value));
        }
    },

    renderView(view) {
        this.currentView = view;
        document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.sub-nav-btn').forEach(l => l.classList.remove('active'));

        const targetView = document.getElementById(`${view}-view`);
        const targetLink = document.querySelector(`.sub-nav-btn[data-view="${view}"]`);

        if (targetView) targetView.classList.add('active');
        if (targetLink) targetLink.classList.add('active');

        // Update Header
        const titles = {
            'dashboard': ['Dashboard', 'Lab management at a glance'],
            'equipment': ['Equipment Inventory', 'Full list of laboratory assets'],
            'add-equipment': ['Manage Equipment', 'Add or update equipment records'],
            'borrow': ['Borrow & Return', 'Track equipment issuance and returns'],
            'add-borrow': ['Request Borrowing', 'Submit a new equipment request'],
            'maintenance': ['Maintenance Log', 'Equipment repair and service tracking'],
            'reports': ['Analytical Reports', 'Visualizing lab usage and health']
        };

        if (titles[view]) {
            const titleEl = document.getElementById('view-title');
            const subTitleEl = document.getElementById('view-subtitle');
            if (titleEl) titleEl.textContent = titles[view][0];
            if (subTitleEl) subTitleEl.textContent = titles[view][1];
        }

        // Page specific rendering
        switch (view) {
            case 'dashboard': this.renderDashboard(); break;
            case 'equipment': this.renderEquipmentList(); break;
            case 'borrow': this.renderBorrowPage(); break;
            case 'add-borrow': this.prepareBorrowForm(); break;
            case 'maintenance': this.renderMaintenancePage(); break;
            case 'add-maintenance': this.prepareMaintenanceForm(); break;
            case 'reports': setTimeout(() => this.renderReports(), 100); break;
        }

        // Close mobile sidebar if open
        document.querySelector('.sidebar').classList.remove('mobile-open');
    },

    toggleMobileMenu() {
        document.querySelector('.sidebar').classList.toggle('mobile-open');
    },

    updateStats() {
        const totalCountEl = document.getElementById('totalCount');
        if (!totalCountEl) return;

        const equipment = DataService.getEquipment();
        const borrows = DataService.getBorrows();
        const maintenance = DataService.getMaintenance();

        totalCountEl.textContent = equipment.length;
        document.getElementById('availableCount').textContent = equipment.filter(e => e.status === 'Available').length;
        document.getElementById('borrowedCount').textContent = equipment.filter(e => e.status === 'Borrowed').length;
        document.getElementById('maintenanceCount').textContent = equipment.filter(e => e.status === 'Maintenance').length;
    },

    renderDashboard() {
        this.updateStats();
        const logs = DataService.getActivity();
        const activityList = document.getElementById('recentActivity');
        if (!activityList) return;
        activityList.innerHTML = logs.map(log => `
            <div class="activity-item">
                <div class="activity-dot" style="background-color: ${this.getActivityColor(log.type)}"></div>
                <div class="activity-info">
                    <p>${log.message}</p>
                    <small>${log.date}</small>
                </div>
            </div>
        `).join('');
    },

    getActivityColor(type) {
        switch (type) {
            case 'add': return 'var(--primary-color)';
            case 'borrow': return 'var(--warning-color)';
            case 'maintenance': return 'var(--danger-color)';
            default: return 'var(--secondary-color)';
        }
    },

    renderEquipmentList() {
        const equipment = DataService.getEquipment();
        this.populateEquipmentTable(equipment);
    },

    populateEquipmentTable(data) {
        const tbody = document.getElementById('equipmentTableBody');
        if (!tbody) return;
        tbody.innerHTML = data.map(item => `
            <tr>
                <td>${item.id}</td>
                <td><strong>${item.name}</strong></td>
                <td>${item.category}</td>
                <td>${item.quantity}</td>
                <td><span class="badge badge-${item.status.toLowerCase().replace(' ', '-')}">${item.status}</span></td>
                <td>${item.location}</td>
                ${this.currentUser.role === 'admin' ? `
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="App.editEquipment('${item.id}')">Edit</button>
                </td>
                ` : '<td style="display:none;"></td>'}
            </tr>
        `).join('');
    },

    filterEquipment(query = null, category = 'All') {
        const equipment = DataService.getEquipment();
        const searchQuery = query || document.getElementById('equipmentSearch').value.toLowerCase();
        const catFilter = category || document.getElementById('categoryFilter').value;

        const filtered = equipment.filter(item => {
            const matchesSearch = item.name.toLowerCase().includes(searchQuery) || item.id.toLowerCase().includes(searchQuery);
            const matchesCat = catFilter === 'All' || item.category === catFilter;
            return matchesSearch && matchesCat;
        });

        this.populateEquipmentTable(filtered);
    },

    editEquipment(id) {
        const equipment = DataService.getEquipment();
        const item = equipment.find(e => e.id === id);
        if (!item) return;

        this.editingId = id;
        this.renderView('add-equipment');

        document.getElementById('formTitle').textContent = 'Edit Equipment';
        document.getElementById('eqName').value = item.name;
        document.getElementById('eqCategory').value = item.category;
        document.getElementById('eqSerial').value = item.serial;
        document.getElementById('eqQuantity').value = item.quantity;
        document.getElementById('eqCondition').value = item.condition;
        document.getElementById('eqLocation').value = item.location;
        document.getElementById('eqDate').value = item.purchaseDate;
    },

    saveEquipmentForm(e) {
        e.preventDefault();
        if (!this.validateForm()) return;

        const formData = {
            name: document.getElementById('eqName').value,
            category: document.getElementById('eqCategory').value,
            serial: document.getElementById('eqSerial').value,
            quantity: document.getElementById('eqQuantity').value,
            condition: document.getElementById('eqCondition').value,
            location: document.getElementById('eqLocation').value,
            purchaseDate: document.getElementById('eqDate').value,
            status: 'Available'
        };

        let equipment = DataService.getEquipment();
        if (this.editingId) {
            equipment = equipment.map(e => e.id === this.editingId ? { ...e, ...formData } : e);
            DataService.addActivity('edit', `Equipment ${formData.name} updated`);
        } else {
            const newId = `EQ${String(equipment.length + 1).padStart(3, '0')}`;
            equipment.push({ id: newId, ...formData });
            DataService.addActivity('add', `New equipment ${formData.name} added`);
        }

        DataService.saveEquipment(equipment);
        this.editingId = null;
        this.clearFormErrors();
        document.getElementById('equipmentForm').reset();
        this.renderView('equipment');
    },

    validateForm() {
        let isValid = true;
        this.clearFormErrors();

        const fields = [
            { id: 'eqName', group: 'eqNameGroup' },
            { id: 'eqSerial', group: 'eqSerialGroup' },
            { id: 'eqQuantity', group: 'eqQuantityGroup' },
            { id: 'eqLocation', group: 'eqLocationGroup' },
            { id: 'eqDate', group: 'eqDateGroup' }
        ];

        fields.forEach(field => {
            const input = document.getElementById(field.id);
            if (!input.value || (field.id === 'eqQuantity' && input.value < 1)) {
                document.getElementById(field.group).classList.add('error');
                isValid = false;
            }
        });

        return isValid;
    },

    clearFormErrors() {
        document.querySelectorAll('.form-group').forEach(group => group.classList.remove('error'));
    },

    prepareBorrowForm() {
        const equipment = DataService.getEquipment().filter(e => e.status === 'Available');
        const select = document.getElementById('brEquipment');
        select.innerHTML = '<option value="">Select Equipment</option>' +
            equipment.map(e => `<option value="${e.name}">${e.name} (${e.id})</option>`).join('');
    },

    saveBorrowForm(e) {
        e.preventDefault();
        if (!this.validateBorrowForm()) return;

        const formData = {
            id: `BR${Date.now().toString().slice(-4)}`,
            studentName: document.getElementById('brStudent').value,
            rollNumber: document.getElementById('brRollNumber').value,
            equipmentName: document.getElementById('brEquipment').value,
            borrowDate: document.getElementById('brDate').value,
            returnDate: document.getElementById('brReturn').value,
            status: 'Pending'
        };

        const borrows = DataService.getBorrows();
        borrows.push(formData);
        DataService.saveBorrows(borrows);
        DataService.addActivity('borrow', `${formData.studentName} requested ${formData.equipmentName}`);

        document.getElementById('borrowForm').reset();
        this.renderView('borrow');
    },

    validateBorrowForm() {
        let isValid = true;
        this.clearFormErrors();

        const fields = [
            { id: 'brStudent', group: 'brStudentGroup' },
            { id: 'brRollNumber', group: 'brRollNumberGroup' },
            { id: 'brEquipment', group: 'brEquipmentGroup' },
            { id: 'brDate', group: 'brDateGroup' },
            { id: 'brReturn', group: 'brReturnGroup' }
        ];

        fields.forEach(field => {
            const input = document.getElementById(field.id);
            if (!input.value) {
                document.getElementById(field.group).classList.add('error');
                isValid = false;
            }
        });

        return isValid;
    },

    prepareMaintenanceForm() {
        const equipment = DataService.getEquipment().filter(e => e.status === 'Available');
        const select = document.getElementById('mlEquipment');
        select.innerHTML = '<option value="">Select Equipment</option>' +
            equipment.map(e => `<option value="${e.name}">${e.name} (${e.id})</option>`).join('');
    },

    saveMaintenanceForm(e) {
        e.preventDefault();
        if (!this.validateMaintenanceForm()) return;

        const formData = {
            id: `ML${Date.now().toString().slice(-4)}`,
            equipmentName: document.getElementById('mlEquipment').value,
            issue: document.getElementById('mlIssue').value,
            technician: document.getElementById('mlTechnician').value,
            reportedDate: document.getElementById('mlDate').value,
            cost: parseFloat(document.getElementById('mlCost').value) || 0,
            status: 'In Progress',
            resolvedDate: ''
        };

        const logs = DataService.getMaintenance();
        logs.push(formData);
        DataService.saveMaintenance(logs);

        // Update equipment status
        let equipment = DataService.getEquipment();
        const eq = equipment.find(e => e.name === formData.equipmentName);
        if (eq) {
            eq.status = 'Maintenance';
            DataService.saveEquipment(equipment);
        }

        DataService.addActivity('maintenance', `${formData.equipmentName} sent for service`);

        document.getElementById('maintenanceForm').reset();
        this.renderView('maintenance');
        this.updateStats();
    },

    validateMaintenanceForm() {
        let isValid = true;
        this.clearFormErrors();

        const fields = [
            { id: 'mlEquipment', group: 'mlEquipmentGroup' },
            { id: 'mlIssue', group: 'mlIssueGroup' },
            { id: 'mlTechnician', group: 'mlTechnicianGroup' },
            { id: 'mlDate', group: 'mlDateGroup' },
            { id: 'mlCost', group: 'mlCostGroup' }
        ];

        fields.forEach(field => {
            const input = document.getElementById(field.id);
            if (!input.value) {
                document.getElementById(field.group).classList.add('error');
                isValid = false;
            }
        });

        return isValid;
    },

    renderBorrowPage() {
        const borrows = DataService.getBorrows();
        const tbody = document.getElementById('borrowTableBody');
        tbody.innerHTML = borrows.map(item => `
            <tr>
                <td>${item.studentName}</td>
                <td>${item.rollNumber || 'N/A'}</td>
                <td>${item.equipmentName}</td>
                <td>${item.borrowDate}</td>
                <td>${item.returnDate}</td>
                <td><span class="badge ${item.status === 'Approved' ? 'badge-available' : 'badge-borrowed'}">${item.status}</span></td>
                <td>
                    ${item.status === 'Pending' ? `<button class="btn btn-primary btn-sm" onclick="App.approveBorrow('${item.id}')">Approve</button>` : ''}
                    ${item.status === 'Approved' ? `<button class="btn btn-secondary btn-sm" onclick="App.returnEquipment('${item.id}')">Return</button>` : ''}
                </td>
            </tr>
        `).join('');
    },

    approveBorrow(id) {
        let borrows = DataService.getBorrows();
        const borrow = borrows.find(b => b.id === id);
        if (borrow) {
            borrow.status = 'Approved';
            DataService.saveBorrows(borrows);

            // Update equipment status
            let equipment = DataService.getEquipment();
            const eq = equipment.find(e => e.name === borrow.equipmentName);
            if (eq) {
                eq.status = 'Borrowed';
                DataService.saveEquipment(equipment);
            }

            DataService.addActivity('borrow', `${borrow.studentName} approved for ${borrow.equipmentName}`);
            this.renderBorrowPage();
            this.updateStats();
        }
    },

    renderMaintenancePage() {
        const items = DataService.getMaintenance();
        const tbody = document.getElementById('maintenanceTableBody');
        tbody.innerHTML = items.map(item => `
            <tr>
                <td>${item.equipmentName}</td>
                <td>${item.issue}</td>
                <td>${item.reportedDate}</td>
                <td>${item.technician}</td>
                <td>${item.status}</td>
                <td>
                    ${item.status === 'In Progress' ? `<button class="btn btn-success btn-sm" onclick="App.resolveMaintenance('${item.id}')">Resolve</button>` : 'Resolved'}
                </td>
            </tr>
        `).join('');
    },

    renderReports() {
        this.renderDoughnutChart();
        this.renderBarChart();
        this.updateUsageSummary();
    },

    updateUsageSummary() {
        const logs = DataService.getMaintenance();
        const total = logs.reduce((sum, log) => sum + (parseFloat(log.cost) || 0), 0);
        const costEl = document.getElementById('totalMaintCost');
        if (costEl) costEl.textContent = total.toFixed(2);
    },

    renderDoughnutChart() {
        const ctx = document.getElementById('usageChart');
        if (!ctx) return;
        if (this.doughnutChart) this.doughnutChart.destroy();

        const equipment = DataService.getEquipment();
        const statusCounts = {
            Available: equipment.filter(e => e.status === 'Available').length,
            Borrowed: equipment.filter(e => e.status === 'Borrowed').length,
            Maintenance: equipment.filter(e => e.status === 'Maintenance').length
        };

        if (window.Chart) {
            this.doughnutChart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['Available', 'Borrowed', 'Maintenance'],
                    datasets: [{
                        data: [statusCounts.Available, statusCounts.Borrowed, statusCounts.Maintenance],
                        backgroundColor: ['#22c55e', '#f59e0b', '#ef4444'],
                        borderWidth: 0,
                        hoverOffset: 15
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom' } },
                    cutout: '70%',
                    animation: { animateScale: true }
                }
            });
        }
    },

    renderBarChart() {
        const ctx = document.getElementById('usageChartBar');
        if (!ctx) return;
        if (this.barChart) this.barChart.destroy();

        if (window.Chart) {
            this.barChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: ['Jan', 'Feb', 'Mar', 'Apr'],
                    datasets: [{
                        label: 'Check-outs',
                        data: [12, 19, 15, 25],
                        backgroundColor: '#2563eb',
                        borderRadius: 6
                    }, {
                        label: 'Returns',
                        data: [10, 15, 12, 18],
                        backgroundColor: '#93c5fd',
                        borderRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: { beginAtZero: true, grid: { display: false } },
                        x: { grid: { display: false } }
                    },
                    plugins: { legend: { position: 'bottom' } }
                }
            });
        }
    },

    resolveMaintenance(id) {
        let maintenance = DataService.getMaintenance();
        const log = maintenance.find(m => m.id === id);
        if (log) {
            log.status = 'Resolved';
            log.resolvedDate = new Date().toISOString().split('T')[0];
            DataService.saveMaintenance(maintenance);

            // Update equipment status
            let equipment = DataService.getEquipment();
            const eq = equipment.find(e => e.name === log.equipmentName);
            if (eq) {
                eq.status = 'Available';
                DataService.saveEquipment(equipment);
            }

            DataService.addActivity('maintenance', `${log.equipmentName} repair completed`);
            this.renderMaintenancePage();
            this.updateStats();
        }
    },

    returnEquipment(id) {
        let borrows = DataService.getBorrows();
        const borrow = borrows.find(b => b.id === id);
        if (borrow) {
            borrow.status = 'Returned';
            DataService.saveBorrows(borrows);

            // Update equipment status
            let equipment = DataService.getEquipment();
            const eq = equipment.find(e => e.name === borrow.equipmentName);
            if (eq) {
                eq.status = 'Available';
                DataService.saveEquipment(equipment);
            }

            DataService.addActivity('borrow', `${borrow.equipmentName} returned by ${borrow.studentName}`);
            this.renderBorrowPage();
            this.updateStats();
        }
    }
};

// Global Theme Toggle
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('labtrack_theme', newTheme);
    
    // Update chart colors if they exist
    if (App.doughnutChart || App.barChart) {
        App.renderReports();
    }
}

function viewPublicEquipment() {
    const select = document.getElementById('publicCollegeSelect');
    if (!select || !select.value) {
        alert('Please select a college first to view its equipment.');
        // Optionally style the select to indicate error
        if (select) select.style.borderColor = 'var(--danger-color)';
        return;
    }
    localStorage.setItem('selected_public_college', select.value);
    window.location.href = 'dashboard.html';
}

window.onload = () => App.init();
