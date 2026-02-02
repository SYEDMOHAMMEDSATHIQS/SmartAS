// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyA8UiGYqFZoZteypTXHFnV-ghxKkaYOl-Y",
    authDomain: "smartas-b8f3b.firebaseapp.com",
    databaseURL: "https://smartas-b8f3b-default-rtdb.firebaseio.com",
    projectId: "smartas-b8f3b",
    storageBucket: "smartas-b8f3b.firebasestorage.app",
    messagingSenderId: "94411478973",
    appId: "1:94411478973:web:944480b8bc738a9c1664d4",
    measurementId: "G-72P3NSVGM6"
};

firebase.initializeApp(firebaseConfig);
const database = firebase.database();
const auth = firebase.auth();

// Authentication state persistence
let currentUser = null;
let userRole = null;
let currentRollNumber = null;
let currentView = 'students';
let currentData = null;
let currentYear = '';
let currentBranch = '';

// Mock user database (In production, this should be in Firebase)
const mockUsers = {
    'student': {
        'syedmohammedsathiqs.22eee@kongu.edu': { password: '22EER102', rollNumber: '22EER102', name: 'Syed Mohammed Sathiq S' },
        'srinithiks.22eee@kongu.edu': { password: '22EER092', rollNumber: '22EER092', name: 'Srinithi K S' },
        'kathiresansm.22eee@kongu.edu': { password: '22EEL119', rollNumber: '22EEL119', name: 'Kathiresan S M' },
        'saran.22eee@kongu.edu': { password: '22EEL124', rollNumber: '22EEL124', name: 'Saran' },
        'dhaaranesh.22eee@kongu.edu': { password: '22EER018', rollNumber: '22EER018', name: 'Dhaaranesh' },
        'harsitha.22eee@kongu.edu': { password: '22EER038', rollNumber: '22EER038', name: 'Harsitha' },
        'kalaiarasu.22eee@kongu.edu': { password: '22EER043', rollNumber: '22EER043', name: 'Kalaiarasu' },
        'pradeepa.22eee@kongu.edu': { password: '22EER071', rollNumber: '22EER071', name: 'Pradeepa' },
        'rohit.22eee@kongu.edu': { password: '22EER077', rollNumber: '22EER077', name: 'Rohit' },
        'sunfiya.22eee@kongu.edu': { password: '22EER100', rollNumber: '22EER100', name: 'Sunfiya' },
        'subhashree.22eee@kongu.edu': { password: '22EER093', rollNumber: '22EER093', name: 'Subhashree' },
    },
    'staff': {
        'syedmohammedsathiqs@kongu.ac.in': { password: '9025478992', name: 'Mr. S.Syed' },
        'nsenthil_nathan@kongu.ac.in': { password: '9025478992', name: 'Dr. N.Senthilnathan' },
    }
};

// Initialize page
window.onload = function() {
    checkAuthState();
    initializeEventListeners();
};

function checkAuthState() {
    const loggedInUser = localStorage.getItem('attendanceUser');
    const userRole = localStorage.getItem('userRole');
    const userEmail = localStorage.getItem('userEmail');
    
    if (loggedInUser && userRole && userEmail) {
        // Auto-login with stored credentials
        handleAutoLogin(userEmail, userRole);
    }
}

function handleAutoLogin(email, role) {
    if (role === 'student') {
        const user = mockUsers.student[email];
        if (user) {
            setCurrentUser(user.name, email, 'student', user.rollNumber);
            showDashboard('student');
        }
    } else if (role === 'staff') {
        const user = mockUsers.staff[email];
        if (user) {
            setCurrentUser(user.name, email, 'staff');
            showDashboard('staff');
            initializeStaffDashboard();
        }
    }
}

function initializeEventListeners() {
    // Login form submissions
    document.getElementById('studentLoginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        handleStudentLogin();
    });
    
    document.getElementById('staffLoginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        handleStaffLogin();
    });
    
    // Navigation listeners for staff view
    if (document.getElementById('yearSelect')) {
        document.getElementById('yearSelect').addEventListener('change', function() {
            currentYear = this.value;
            loadBranches(this.value);
        });
        
        document.getElementById('branchSelect').addEventListener('change', function() {
            currentBranch = this.value;
            loadSessions();
        });
        
        document.getElementById('dateInput').addEventListener('change', function() {
            loadSessions();
        });
        
        document.getElementById('sessionSelect').addEventListener('change', function() {
            loadData();
        });
    }
}

function switchLoginTab(tab) {
    document.querySelectorAll('.login-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.login-form').forEach(f => f.classList.remove('active'));
    
    if (tab === 'student') {
        document.querySelector('.login-tab[onclick*="student"]').classList.add('active');
        document.getElementById('studentLoginForm').classList.add('active');
    } else {
        document.querySelector('.login-tab[onclick*="staff"]').classList.add('active');
        document.getElementById('staffLoginForm').classList.add('active');
    }
}

function togglePasswordVisibility(inputId) {
    const passwordInput = document.getElementById(inputId);
    const toggleButton = passwordInput.parentElement.querySelector('.password-toggle');
    const icon = toggleButton.querySelector('i');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
        toggleButton.classList.add('show');
    } else {
        passwordInput.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
        toggleButton.classList.remove('show');
    }
}

function handleStudentLogin() {
    const email = document.getElementById('studentEmail').value;
    const password = document.getElementById('studentPassword').value;
    
    // Validate email format
    if (!email.endsWith('@kongu.edu')) {
        showLoginError('Please use your college email address (@kongu.edu)');
        return;
    }
    
    // Check against mock database
    const user = mockUsers.student[email];
    if (!user) {
        showLoginError('Student not found. Please check your email.');
        return;
    }
    
    if (user.password !== password) {
        showLoginError('Incorrect password. Please use your roll number as password.');
        return;
    }
    
    // Login successful
    setCurrentUser(user.name, email, 'student', user.rollNumber);
    showDashboard('student');
    loadStudentData(user.rollNumber);
    
    // Store login info
    localStorage.setItem('attendanceUser', user.name);
    localStorage.setItem('userRole', 'student');
    localStorage.setItem('userEmail', email);
}

function handleStaffLogin() {
    const email = document.getElementById('staffEmail').value;
    const password = document.getElementById('staffPassword').value;
    
    // Check against mock database
    const user = mockUsers.staff[email];
    if (!user) {
        showLoginError('Staff not found. Please check your email.');
        return;
    }
    
    if (user.password !== password) {
        showLoginError('Incorrect password.');
        return;
    }
    
    // Login successful
    setCurrentUser(user.name, email, 'staff');
    showDashboard('staff');
    initializeStaffDashboard();
    
    // Store login info
    localStorage.setItem('attendanceUser', user.name);
    localStorage.setItem('userRole', 'staff');
    localStorage.setItem('userEmail', email);
}

function showLoginError(message) {
    alert('Login Error: ' + message); // In production, use a better error display
}

function setCurrentUser(name, email, role, rollNumber = null) {
    currentUser = { name, email, role, rollNumber };
    userRole = role;
    currentRollNumber = rollNumber;
    
    // Update UI
    document.getElementById('userName').textContent = name;
    document.getElementById('userEmail').textContent = email;
    document.getElementById('userRole').textContent = role.charAt(0).toUpperCase() + role.slice(1);
    document.getElementById('roleBadge').style.display = 'flex';
    
    // Set welcome message
    document.getElementById('welcomeMessage').textContent = 
        `Welcome ${name}! ${role === 'staff' ? 'Staff Dashboard' : 'Student Portal'}`;
}

function showDashboard(role) {
    // Hide login page
    document.getElementById('loginPage').classList.remove('active');
    
    // Show dashboard
    document.getElementById('dashboardPage').classList.add('active');
    
    // Show appropriate view
    if (role === 'student') {
        document.getElementById('studentView').classList.add('active');
        document.getElementById('staffView').classList.remove('active');
    } else {
        document.getElementById('studentView').classList.remove('active');
        document.getElementById('staffView').classList.add('active');
    }
}

function logout() {
    currentUser = null;
    userRole = null;
    currentRollNumber = null;
    
    // Clear localStorage
    localStorage.removeItem('attendanceUser');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userEmail');
    
    // Show login page
    document.getElementById('dashboardPage').classList.remove('active');
    document.getElementById('loginPage').classList.add('active');
    
    // Reset login forms
    document.getElementById('studentEmail').value = '';
    document.getElementById('studentPassword').value = '';
    document.getElementById('staffEmail').value = '';
    document.getElementById('staffPassword').value = '';
}

// Student Functions
async function loadStudentData(rollNumber) {
    showStudentLoading();
    
    try {
        // Get all attendance records for the student
        const snapshot = await database.ref('Attendance').once('value');
        const attendanceData = snapshot.val();
        
        let allRecords = [];
        let totalPresent = 0;
        let totalAbsent = 0;
        
        // Search through all years and branches for this student
        Object.entries(attendanceData || {}).forEach(([year, yearData]) => {
            Object.entries(yearData || {}).forEach(([branch, branchData]) => {
                const studentData = branchData.Students?.[rollNumber];
                if (studentData) {
                    Object.entries(studentData).forEach(([date, sessions]) => {
                        Object.entries(sessions).forEach(([session, record]) => {
                            allRecords.push(record);
                            if (record.status === 'Present') totalPresent++;
                            else totalAbsent++;
                        });
                    });
                }
            });
        });
        
        // Update student profile
        document.getElementById('studentName').textContent = currentUser.name;
        document.getElementById('studentRoll').textContent = rollNumber;
        
        // Update attendance summary
        const totalRecords = totalPresent + totalAbsent;
        const attendancePercentage = totalRecords > 0 ? ((totalPresent / totalRecords) * 100).toFixed(2) : 0;
        
        document.getElementById('studentAttendanceSummary').innerHTML = `
            <div class="summary-card">
                <h4>Total Records</h4>
                <div class="value">${totalRecords}</div>
            </div>
            <div class="summary-card present">
                <h4>Present</h4>
                <div class="value">${totalPresent}</div>
            </div>
            <div class="summary-card absent">
                <h4>Absent</h4>
                <div class="value">${totalAbsent}</div>
            </div>
            <div class="summary-card">
                <h4>Attendance %</h4>
                <div class="value">${attendancePercentage}%</div>
            </div>
        `;
        
        // Update attendance history
        renderStudentHistory(allRecords);
        
    } catch (error) {
        console.error('Error loading student data:', error);
        showStudentError('Failed to load attendance data');
    }
}

function renderStudentHistory(records) {
    if (!records || records.length === 0) {
        document.getElementById('studentAttendanceHistory').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-times fa-3x"></i>
                <h3>No Attendance Records Found</h3>
            </div>
        `;
        return;
    }
    
    // Sort by date (newest first)
    records.sort((a, b) => {
        const dateA = new Date(a.date.split('-').reverse().join('-'));
        const dateB = new Date(b.date.split('-').reverse().join('-'));
        return dateB - dateA;
    });
    
    let html = `
        <h3><i class="fas fa-history"></i> Attendance History</h3>
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Session</th>
                    <th>Status</th>
                    <th>Attendance Time</th>
                    <th>Upload Time</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    records.forEach(record => {
        const statusClass = record.status === 'Present' ? 'status-present' : 'status-absent';
        html += `
            <tr>
                <td>${record.date}</td>
                <td>${record.session}</td>
                <td class="${statusClass}">${record.status}</td>
                <td>${record.attendance_time || 'N/A'}</td>
                <td>${record.upload_time || 'N/A'}</td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    document.getElementById('studentAttendanceHistory').innerHTML = html;
}

function showStudentLoading() {
    document.getElementById('studentAttendanceSummary').innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            <p>Loading attendance data...</p>
        </div>
    `;
    document.getElementById('studentAttendanceHistory').innerHTML = '';
}

function showStudentError(message) {
    document.getElementById('studentAttendanceSummary').innerHTML = `
        <div class="error">
            <i class="fas fa-exclamation-triangle"></i>
            <p>${message}</p>
        </div>
    `;
}

// Staff Functions
function initializeStaffDashboard() {
    setDefaultDate();
    loadYears();
}

function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('dateInput').value = today;
}

async function loadYears() {
    try {
        const snapshot = await database.ref('Attendance').once('value');
        const years = snapshot.val();
        const yearSelect = document.getElementById('yearSelect');
        yearSelect.innerHTML = '<option value="">Select Year</option>';
        
        if (years) {
            const yearsList = Object.keys(years);
            yearsList.forEach(year => {
                const option = document.createElement('option');
                option.value = year;
                option.textContent = year;
                yearSelect.appendChild(option);
            });
            
            // Auto-select first year
            if (yearsList.length > 0) {
                yearSelect.value = yearsList[0];
                currentYear = yearsList[0];
                await loadBranches(yearsList[0]);
            }
        }
    } catch (error) {
        showError('Failed to load years: ' + error.message);
    }
}

async function loadBranches(year) {
    if (!year) return;
    try {
        const snapshot = await database.ref(`Attendance/${year}`).once('value');
        const branches = snapshot.val();
        const branchSelect = document.getElementById('branchSelect');
        branchSelect.innerHTML = '<option value="">Select Branch</option>';
        
        if (branches) {
            const branchList = Object.keys(branches);
            branchList.forEach(branch => {
                const option = document.createElement('option');
                option.value = branch;
                option.textContent = branch;
                branchSelect.appendChild(option);
            });
            
            // Auto-select first branch
            if (branchList.length > 0) {
                branchSelect.value = branchList[0];
                currentBranch = branchList[0];
                await loadSessions();
            }
        }
    } catch (error) {
        showError('Failed to load branches: ' + error.message);
    }
}

async function loadSessions() {
    const year = document.getElementById('yearSelect').value;
    const branch = document.getElementById('branchSelect').value;
    const date = document.getElementById('dateInput').value;
    
    if (!year || !branch || !date) return;

    try {
        const formattedDate = formatDateForFirebase(date);
        const snapshot = await database.ref(`Attendance/${year}/${branch}/Sessions/${formattedDate}`).once('value');
        const sessions = snapshot.val();
        const sessionSelect = document.getElementById('sessionSelect');
        sessionSelect.innerHTML = '<option value="">Select Session</option>';
        
        if (sessions) {
            const sessionList = [];
            Object.keys(sessions).forEach(session => {
                if (session !== 'Summary') {
                    sessionList.push(session);
                    const option = document.createElement('option');
                    option.value = session;
                    option.textContent = session;
                    sessionSelect.appendChild(option);
                }
            });
            
            // Auto-select first session
            if (sessionList.length > 0) {
                sessionSelect.value = sessionList[0];
                await loadData();
            } else {
                sessionSelect.innerHTML = '<option value="">No sessions found</option>';
                showError('No sessions found for this date');
            }
        } else {
            sessionSelect.innerHTML = '<option value="">No sessions found</option>';
            showError('No sessions found for this date');
        }
    } catch (error) {
        console.error('Failed to load sessions:', error);
        showError('Failed to load sessions');
    }
}

function formatDateForFirebase(dateString) {
    const [year, month, day] = dateString.split('-');
    return `${day}-${month}-${year}`;
}

function formatDateForDisplay(firebaseDate) {
    const [day, month, year] = firebaseDate.split('-');
    return `${day}-${month}-${year}`;
}

function switchView(view) {
    currentView = view;
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    event.target.classList.add('active');
    loadData();
}

async function loadData() {
    const year = document.getElementById('yearSelect').value;
    const branch = document.getElementById('branchSelect').value;
    const date = document.getElementById('dateInput').value;
    const session = document.getElementById('sessionSelect').value;

    if (!year || !branch) {
        showError('Please select year and branch first');
        return;
    }

    showLoading();

    try {
        let data;
        if (currentView === 'students' && date && session) {
            data = await loadStudentDataForStaff(year, branch, date, session);
        } else if (currentView === 'sessions' && date) {
            data = await loadSessionData(year, branch, date);
        } else if (currentView === 'daily' && date) {
            data = await loadDailyData(year, branch, date);
        } else if (currentView === 'allstudents') {
            data = await loadAllStudentsData(year, branch);
        } else {
            showError('Please select required filters for this view');
            return;
        }

        currentData = data;
        renderData(data);
    } catch (error) {
        showError('Failed to load data: ' + error.message);
    }
}

async function loadStudentDataForStaff(year, branch, date, session) {
    const formattedDate = formatDateForFirebase(date);
    const snapshot = await database.ref(`Attendance/${year}/${branch}/Sessions/${formattedDate}/${session}/Students`).once('value');
    const students = snapshot.val();
    
    const summarySnapshot = await database.ref(`Attendance/${year}/${branch}/Sessions/${formattedDate}/${session}/Summary`).once('value');
    const summary = summarySnapshot.val();

    return { type: 'students', students, summary, date, session, formattedDate };
}

async function loadSessionData(year, branch, date) {
    const formattedDate = formatDateForFirebase(date);
    const snapshot = await database.ref(`Attendance/${year}/${branch}/Sessions/${formattedDate}`).once('value');
    const sessions = snapshot.val();
    return { type: 'sessions', sessions, date: formattedDate };
}

async function loadDailyData(year, branch, date) {
    const formattedDate = formatDateForFirebase(date);
    const snapshot = await database.ref(`Attendance/${year}/${branch}/Daily/${formattedDate}/Sessions`).once('value');
    const sessions = snapshot.val();
    return { type: 'daily', sessions, date: formattedDate };
}

async function loadAllStudentsData(year, branch) {
    const snapshot = await database.ref(`Attendance/${year}/${branch}/Students`).once('value');
    const students = snapshot.val();
    return { type: 'allstudents', students };
}

function renderData(data) {
    const content = document.getElementById('content');
    
    if (!data || Object.keys(data).length === 0) {
        content.innerHTML = '<div class="empty-state"><h2>No Data Found</h2></div>';
        return;
    }

    if (data.type === 'students') {
        renderStudentViewForStaff(data, content);
    } else if (data.type === 'sessions') {
        renderSessionView(data, content);
    } else if (data.type === 'daily') {
        renderDailyView(data, content);
    } else if (data.type === 'allstudents') {
        renderAllStudentsView(data, content);
    }
}

function renderStudentViewForStaff(data, content) {
    let html = '';

    if (data.summary) {
        html += `
            <div class="summary-cards">
                <div class="card">
                    <h3>Total Students</h3>
                    <div class="value">${data.summary.total_students || 0}</div>
                </div>
                <div class="card">
                    <h3>Present</h3>
                    <div class="value present">${data.summary.present_count || 0}</div>
                </div>
                <div class="card">
                    <h3>Absent</h3>
                    <div class="value absent">${data.summary.absent_count || 0}</div>
                </div>
                <div class="card">
                    <h3>Attendance %</h3>
                    <div class="value">${data.summary.attendance_percentage || 0}%</div>
                </div>
            </div>
        `;
    }

    if (data.students) {
        html += `
            <table>
                <thead>
                    <tr>
                        <th>Roll Number</th>
                        <th>Name</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Session</th>
                        <th>Attendance Time</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        Object.values(data.students).forEach(student => {
            const statusClass = student.status === 'Present' ? 'status-present' : 'status-absent';
            const displayDate = formatDateForDisplay(student.date);
            
            html += `
                <tr>
                    <td>${student.roll_number}</td>
                    <td>${student.name}</td>
                    <td class="${statusClass}">${student.status}</td>
                    <td>${displayDate}</td>
                    <td>${student.session}</td>
                    <td>${student.attendance_time || 'N/A'}</td>
                    <td>
                        <button class="view-details-btn" onclick="viewStudentDetails('${student.roll_number}')">
                            <i class="fas fa-eye"></i> Details
                        </button>
                        <button class="edit-btn" onclick="editAttendance('${student.roll_number}', '${student.status}', '${student.date}', '${student.session}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                    </td>
                </tr>
            `;
        });

        html += '</tbody></table>';
    } else {
        html += '<div class="empty-state"><h2>No student data found</h2></div>';
    }

    content.innerHTML = html;
}

function renderSessionView(data, content) {
    if (!data.sessions) {
        content.innerHTML = '<div class="empty-state"><h2>No session data found</h2></div>';
        return;
    }

    let html = '<table><thead><tr><th>Session</th><th>Total Students</th><th>Present</th><th>Absent</th><th>Attendance %</th><th>Time</th></tr></thead><tbody>';

    Object.entries(data.sessions).forEach(([sessionName, sessionData]) => {
        if (sessionData.Summary) {
            const summary = sessionData.Summary;
            html += `
                <tr>
                    <td>${sessionName}</td>
                    <td>${summary.total_students || 0}</td>
                    <td class="status-present">${summary.present_count || 0}</td>
                    <td class="status-absent">${summary.absent_count || 0}</td>
                    <td>${summary.attendance_percentage || 0}%</td>
                    <td>${summary.attendance_time || 'N/A'}</td>
                </tr>
            `;
        }
    });

    html += '</tbody></table>';
    content.innerHTML = html;
}

function renderDailyView(data, content) {
    if (!data.sessions) {
        content.innerHTML = '<div class="empty-state"><h2>No daily data found</h2></div>';
        return;
    }

    let html = '<table><thead><tr><th>Session</th><th>Total Students</th><th>Present</th><th>Absent</th><th>Attendance %</th><th>Date</th><th>Time</th></tr></thead><tbody>';

    Object.values(data.sessions).forEach(session => {
        html += `
            <tr>
                <td>${session.session_name}</td>
                <td>${session.total_students || 0}</td>
                <td class="status-present">${session.present_count || 0}</td>
                <td class="status-absent">${session.absent_count || 0}</td>
                <td>${session.attendance_percentage || 0}%</td>
                <td>${session.date}</td>
                <td>${session.attendance_time || 'N/A'}</td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    content.innerHTML = html;
}

function renderAllStudentsView(data, content) {
    if (!data.students) {
        content.innerHTML = '<div class="empty-state"><h2>No student data found</h2></div>';
        return;
    }

    let html = '<table><thead><tr><th>Roll Number</th><th>Name</th><th>Total Records</th><th>Actions</th></tr></thead><tbody>';

    const studentMap = {};
    
    Object.entries(data.students).forEach(([rollNumber, dateRecords]) => {
        let studentName = '';
        let recordCount = 0;
        
        Object.values(dateRecords).forEach(sessions => {
            Object.values(sessions).forEach(student => {
                if (!studentName && student.name) {
                    studentName = student.name;
                }
                recordCount++;
            });
        });
        
        studentMap[rollNumber] = { name: studentName, count: recordCount };
    });

    Object.entries(studentMap).forEach(([rollNumber, info]) => {
        html += `
            <tr>
                <td>${rollNumber}</td>
                <td>${info.name}</td>
                <td>${info.count} records</td>
                <td>
                    <button class="view-details-btn" onclick="viewStudentDetails('${rollNumber}')">
                        <i class="fas fa-eye"></i> View History
                    </button>
                </td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    content.innerHTML = html;
}

// Enhanced viewStudentDetails function
async function viewStudentDetails(rollNumber) {
    const year = document.getElementById('yearSelect').value;
    const branch = document.getElementById('branchSelect').value;

    if (!year || !branch) {
        alert('Please select year and branch first');
        return;
    }

    try {
        const snapshot = await database.ref(`Attendance/${year}/${branch}/Students/${rollNumber}`).once('value');
        const studentData = snapshot.val();

        if (!studentData) {
            alert('No data found for this student');
            return;
        }

        let studentName = '';
        const attendanceRecords = [];
        let presentCount = 0;
        let absentCount = 0;

        Object.entries(studentData).forEach(([date, sessions]) => {
            Object.entries(sessions).forEach(([session, record]) => {
                if (!studentName && record.name) {
                    studentName = record.name;
                }
                attendanceRecords.push({...record, date, session});
                if (record.status === 'Present') presentCount++;
                else absentCount++;
            });
        });

        const totalRecords = presentCount + absentCount;
        const attendancePercentage = totalRecords > 0 ? ((presentCount / totalRecords) * 100).toFixed(2) : 0;

        let modalHtml = `
            <div class="student-info">
                <h3><i class="fas fa-user-circle"></i> Student Information</h3> <br>
                <div class="info-grid">
                    <div class="info-item">
                        <span class="info-label"style="font-weight: bold;">Roll Number : </span>
                        <span class="info-value" >${rollNumber}</span>
                    </div><br>
                    <div class="info-item">
                        <span class="info-label"style="font-weight: bold;">Name : </span>
                        <span class="info-value">${studentName}</span>
                    </div><br>
                    <div class="info-item">
                        <span class="info-label"style="font-weight: bold;">Total Records : </span>
                        <span class="info-value">${totalRecords}</span>
                    </div><br>
                    <div class="info-item">
                        <span class="info-label"style="font-weight: bold;">Present : </span>
                        <span class="info-value" style="color: #28a745;">${presentCount}</span>
                    </div><br>
                    <div class="info-item">
                        <span class="info-label"style="font-weight: bold;">Absent : </span>
                        <span class="info-value" style="color: #dc3545;">${absentCount}</span>
                    </div><br>
                    <div class="info-item">
                        <span class="info-label"style="font-weight: bold;">Attendance(%) : </span>
                        <span class="info-value" style="color: #28a745;font-weight: bold;">${attendancePercentage}%</span>
                    </div>
                    <br>
                </div>
            </div>

            <h3 style="margin-bottom: 15px;"><i class="fas fa-history"></i> Complete Attendance History</h3>
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Session</th>
                        <th>Status</th>
                        <th>Time</th>
                        <th>Upload Time</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        attendanceRecords.sort((a, b) => {
            const dateA = new Date(a.date.split('-').reverse().join('-'));
            const dateB = new Date(b.date.split('-').reverse().join('-'));
            return dateB - dateA;
        });

        attendanceRecords.forEach(record => {
            const statusClass = record.status === 'Present' ? 'status-present' : 'status-absent';
            const displayDate = formatDateForDisplay(record.date);
            
            modalHtml += `
                <tr>
                    <td>${displayDate}</td>
                    <td>${record.session}</td>
                    <td class="${statusClass}">${record.status}</td>
                    <td>${record.attendance_time || 'N/A'}</td>
                    <td>${record.upload_time || 'N/A'}</td>
                    <td>
                        <button class="edit-btn" onclick="editAttendance('${rollNumber}', '${record.status}', '${record.date}', '${record.session}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                    </td>
                </tr>
            `;
        });

        modalHtml += '</tbody></table>';

        document.getElementById('modalBody').innerHTML = modalHtml;
        document.getElementById('studentModal').classList.add('active');

    } catch (error) {
        alert('Error loading student details: ' + error.message);
    }
}

// Edit Attendance Function - CORRECTED VERSION
async function editAttendance(rollNumber, currentStatus, date, session) {
    const year = document.getElementById('yearSelect').value;
    const branch = document.getElementById('branchSelect').value;
    
    if (!year || !branch) {
        alert('Please select year and branch first');
        return;
    }
    
    const newStatus = currentStatus === 'Present' ? 'Absent' : 'Present';
    const formattedDate = date; // Already in Firebase format from the data
    
    // Ask for confirmation
    const confirmEdit = confirm(`Change attendance for ${rollNumber} from ${currentStatus} to ${newStatus}?\nDate: ${formatDateForDisplay(date)}\nSession: ${session}`);
    
    if (!confirmEdit) return;
    
    try {
        // Update timestamp
        const updateTime = new Date().toISOString();
        
        // Get the student's current data to preserve name and other fields
        const studentRef = database.ref(`Attendance/${year}/${branch}/Sessions/${formattedDate}/${session}/Students/${rollNumber}`);
        const studentSnapshot = await studentRef.once('value');
        const currentData = studentSnapshot.val();
        
        if (!currentData) {
            alert('Student record not found!');
            return;
        }
        
        // Update in Sessions path - Update existing record
        await studentRef.update({
            status: newStatus,
            updated_by: currentUser.email,
            updated_at: updateTime,
            // Preserve existing data
            name: currentData.name,
            roll_number: currentData.roll_number,
            date: currentData.date,
            session: currentData.session,
            attendance_time: currentData.attendance_time,
            upload_time: currentData.upload_time
        });
        
        // Update in Students path - Update existing record
        const studentHistoryRef = database.ref(`Attendance/${year}/${branch}/Students/${rollNumber}/${formattedDate}/${session}`);
        await studentHistoryRef.update({
            status: newStatus,
            updated_by: currentUser.email,
            updated_at: updateTime,
            // Preserve existing data
            name: currentData.name,
            roll_number: currentData.roll_number,
            date: currentData.date,
            session: currentData.session,
            attendance_time: currentData.attendance_time,
            upload_time: currentData.upload_time
        });
        
        // Update summary counts
        await updateSummaryCounts(year, branch, formattedDate, session);
        
        alert('Attendance updated successfully!');
        
        // Refresh the data
        if (document.getElementById('studentModal').classList.contains('active')) {
            closeModal();
            viewStudentDetails(rollNumber);
        } else {
            loadData();
        }
        
    } catch (error) {
        console.error('Error updating attendance:', error);
        alert('Failed to update attendance: ' + error.message);
    }
}

async function updateSummaryCounts(year, branch, date, session) {
    try {
        // Get current session data
        const snapshot = await database.ref(`Attendance/${year}/${branch}/Sessions/${date}/${session}/Students`).once('value');
        const students = snapshot.val();
        
        if (!students) return;
        
        // Calculate counts
        let totalStudents = 0;
        let presentCount = 0;
        let absentCount = 0;
        
        Object.values(students).forEach(student => {
            totalStudents++;
            if (student.status === 'Present') presentCount++;
            else absentCount++;
        });
        
        const attendancePercentage = totalStudents > 0 ? ((presentCount / totalStudents) * 100).toFixed(2) : 0;
        
        // Update summary
        const summaryRef = database.ref(`Attendance/${year}/${branch}/Sessions/${date}/${session}/Summary`);
        await summaryRef.update({
            total_students: totalStudents,
            present_count: presentCount,
            absent_count: absentCount,
            attendance_percentage: attendancePercentage,
            updated_at: new Date().toISOString()
        });
        
        // Also update Daily summary
        await updateDailySummary(year, branch, date);
        
    } catch (error) {
        console.error('Error updating summary:', error);
    }
}

async function updateDailySummary(year, branch, date) {
    try {
        const snapshot = await database.ref(`Attendance/${year}/${branch}/Sessions/${date}`).once('value');
        const sessions = snapshot.val();
        
        if (!sessions) return;
        
        let totalStudents = 0;
        let totalPresent = 0;
        let totalAbsent = 0;
        
        Object.entries(sessions).forEach(([sessionName, sessionData]) => {
            if (sessionData.Summary) {
                totalStudents += sessionData.Summary.total_students || 0;
                totalPresent += sessionData.Summary.present_count || 0;
                totalAbsent += sessionData.Summary.absent_count || 0;
            }
        });
        
        const attendancePercentage = totalStudents > 0 ? ((totalPresent / totalStudents) * 100).toFixed(2) : 0;
        
        // Update daily summary
        const dailyRef = database.ref(`Attendance/${year}/${branch}/Daily/${date}/Sessions/Daily`);
        await dailyRef.update({
            session_name: 'Daily Summary',
            total_students: totalStudents,
            present_count: totalPresent,
            absent_count: totalAbsent,
            attendance_percentage: attendancePercentage,
            date: date,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Error updating daily summary:', error);
    }
}

// Analytics Function
async function showAnalytics() {
    const year = document.getElementById('yearSelect').value;
    const branch = document.getElementById('branchSelect').value;
    
    if (!year || !branch) {
        alert('Please select year and branch first');
        return;
    }
    
    try {
        // Get all sessions data
        const snapshot = await database.ref(`Attendance/${year}/${branch}/Sessions`).once('value');
        const sessionsData = snapshot.val();
        
        if (!sessionsData) {
            alert('No data available for analytics');
            return;
        }
        
        // Calculate analytics
        let totalSessions = 0;
        let totalAttendance = 0;
        let sessionCount = 0;
        const dailyAttendance = {};
        
        Object.entries(sessionsData).forEach(([date, sessions]) => {
            Object.entries(sessions).forEach(([sessionName, sessionData]) => {
                if (sessionData.Summary) {
                    totalSessions++;
                    totalAttendance += parseFloat(sessionData.Summary.attendance_percentage || 0);
                    sessionCount++;
                    
                    // Group by date for daily averages
                    if (!dailyAttendance[date]) {
                        dailyAttendance[date] = { total: 0, count: 0 };
                    }
                    dailyAttendance[date].total += parseFloat(sessionData.Summary.attendance_percentage || 0);
                    dailyAttendance[date].count++;
                }
            });
        });
        
        const averageAttendance = sessionCount > 0 ? (totalAttendance / sessionCount).toFixed(2) : 0;
        
        // Prepare analytics HTML
        let html = `
            <div class="analytics-container">
                <div class="chart-container">
                    <h3><i class="fas fa-chart-bar"></i> Overall Statistics</h3>
                    <div class="stats-grid">
                        <div class="stat-card">
                            <h4>Total Sessions</h4>
                            <div class="stat-value">${totalSessions}</div>
                        </div>
                        <div class="stat-card">
                            <h4>Average Attendance</h4>
                            <div class="stat-value">${averageAttendance}%</div>
                        </div>
                    </div>
                </div>
                
                <div class="chart-container">
                    <h3><i class="fas fa-calendar-alt"></i> Daily Attendance Trend</h3>
                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Sessions</th>
                                <th>Average %</th>
                            </tr>
                        </thead>
                        <tbody>
        `;
        
        // Sort dates (newest first)
        const sortedDates = Object.keys(dailyAttendance).sort((a, b) => {
            const dateA = new Date(a.split('-').reverse().join('-'));
            const dateB = new Date(b.split('-').reverse().join('-'));
            return dateB - dateA;
        });
        
        // Show last 10 days
        sortedDates.slice(0, 10).forEach(date => {
            const dailyAvg = (dailyAttendance[date].total / dailyAttendance[date].count).toFixed(2);
            html += `
                <tr>
                    <td>${formatDateForDisplay(date)}</td>
                    <td>${dailyAttendance[date].count}</td>
                    <td>${dailyAvg}%</td>
                </tr>
            `;
        });
        
        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        
        document.getElementById('analyticsModalBody').innerHTML = html;
        document.getElementById('analyticsModal').classList.add('active');
        
    } catch (error) {
        console.error('Error loading analytics:', error);
        alert('Failed to load analytics: ' + error.message);
    }
}

// Utility Functions
function closeModal() {
    document.getElementById('studentModal').classList.remove('active');
}

function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
}

function closeAnalyticsModal() {
    document.getElementById('analyticsModal').classList.remove('active');
}

// Close modals when clicking outside
document.getElementById('studentModal').addEventListener('click', function(e) {
    if (e.target === this) closeModal();
});

document.getElementById('editModal').addEventListener('click', function(e) {
    if (e.target === this) closeEditModal();
});

document.getElementById('analyticsModal').addEventListener('click', function(e) {
    if (e.target === this) closeAnalyticsModal();
});

function showLoading() {
    document.getElementById('content').innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading data...</p></div>';
}

function showError(message) {
    document.getElementById('content').innerHTML = `<div class="error">⚠️ ${message}</div>`;
}

function refreshData() {
    loadData();
}

function exportData() {
    if (!currentData) {
        alert('No data to export. Please wait for data to load.');
        return;
    }

    let csv = '';
    
    if (currentData.type === 'students' && currentData.students) {
        csv = 'Roll Number,Name,Status,Date,Session,Attendance Time\n';
        Object.values(currentData.students).forEach(student => {
            const displayDate = formatDateForDisplay(student.date);
            csv += `${student.roll_number},${student.name},${student.status},${displayDate},${student.session},${student.attendance_time || 'N/A'}\n`;
        });
    } else if (currentData.type === 'allstudents' && currentData.students) {
        csv = 'Roll Number,Name,Date,Session,Status,Attendance Time,Upload Time\n';
        Object.entries(currentData.students).forEach(([rollNumber, dateRecords]) => {
            Object.values(dateRecords).forEach(sessions => {
                Object.values(sessions).forEach(student => {
                    const displayDate = formatDateForDisplay(student.date);
                    csv += `${student.roll_number},${student.name},${displayDate},${student.session},${student.status},${student.attendance_time || 'N/A'},${student.upload_time || 'N/A'}\n`;
                });
            });
        });
    }

    if (csv) {
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `attendance_${new Date().toISOString()}.csv`;
        a.click();
    } else {
        alert('No data available to export');
    }
}
