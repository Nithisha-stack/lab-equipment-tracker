// Authentication Logic (Simulated Firebase Auth)

function toggleAuth(mode) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const tabLogin = document.getElementById('tabLogin');
    const tabRegister = document.getElementById('tabRegister');
    
    document.getElementById('errorMsg').style.display = 'none';
    document.getElementById('regErrorMsg').style.display = 'none';

    if (mode === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        tabLogin.classList.add('active');
        tabRegister.classList.remove('active');
    } else {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        tabLogin.classList.remove('active');
        tabRegister.classList.add('active');
    }
}

function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    const users = JSON.parse(localStorage.getItem('labtrack_users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        // Successful login
        const sessionData = {
            role: user.role,
            collegeId: user.collegeId,
            name: user.name
        };
        localStorage.setItem('labtrack_session', JSON.stringify(sessionData));
        window.location.href = 'dashboard.html';
    } else {
        // Failed login
        document.getElementById('errorMsg').style.display = 'block';
    }
}

function handleRegister(event) {
    event.preventDefault();
    
    const collegeName = document.getElementById('regCollege').value.trim();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;

    const users = JSON.parse(localStorage.getItem('labtrack_users') || '[]');
    const colleges = JSON.parse(localStorage.getItem('labtrack_colleges') || '[]');

    // Check if email already exists
    if (users.some(u => u.email === email)) {
        const errorMsg = document.getElementById('regErrorMsg');
        errorMsg.textContent = 'Email already exists.';
        errorMsg.style.display = 'block';
        return;
    }

    // Generate College ID
    const collegeId = 'COLLEGE_' + Date.now().toString(36).toUpperCase();

    // Create and save new college
    colleges.push({
        id: collegeId,
        name: collegeName
    });
    localStorage.setItem('labtrack_colleges', JSON.stringify(colleges));

    // Create and save new user
    const newUser = {
        email: email,
        password: password,
        name: name,
        role: 'admin',
        collegeId: collegeId
    };
    users.push(newUser);
    localStorage.setItem('labtrack_users', JSON.stringify(users));

    // Auto login
    const sessionData = {
        role: newUser.role,
        collegeId: newUser.collegeId,
        name: newUser.name
    };
    localStorage.setItem('labtrack_session', JSON.stringify(sessionData));
    
    // Automatically select this college for public view too
    localStorage.setItem('selected_public_college', collegeId);
    
    window.location.href = 'dashboard.html';
}

// Redirect if already logged in
window.onload = () => {
    // Ensure system data is initialized so colleges exist
    if (typeof DataService !== 'undefined') {
        DataService.initSystemData();
    }
    
    if (localStorage.getItem('labtrack_session')) {
        window.location.href = 'dashboard.html';
    }
};
