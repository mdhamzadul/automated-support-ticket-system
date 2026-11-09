document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const roleSelect = document.getElementById('roleSelect');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const togglePasswordBtn = document.getElementById('togglePassword');
  const alertBox = document.getElementById('alertBox');
  const forgotPasswordLink = document.getElementById('forgotPasswordLink');
  const submitBtn = document.getElementById('submitBtn');
  const brandTitle = document.getElementById('brandTitle');

  const loginAdminQuickBtn = document.getElementById('loginAdminQuickBtn');
  const loginMemberQuickBtn = document.getElementById('loginMemberQuickBtn');

  // Load configured brand title if set
  if (typeof DataStore !== 'undefined') {
    const settings = DataStore.getSettings();
    if (settings && settings.systemName) {
      brandTitle.textContent = settings.systemName;
    }
  }

  // Update default email when role changes
  roleSelect.addEventListener('change', () => {
    if (roleSelect.value === 'admin') {
      emailInput.value = 'admin@support.com';
    } else {
      emailInput.value = 'alex@company.com';
    }
  });

  // Toggle password visibility
  togglePasswordBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    togglePasswordBtn.textContent = isPassword ? '🙈' : '👁️';
  });

  // Quick 1-click access
  loginAdminQuickBtn.addEventListener('click', () => {
    roleSelect.value = 'admin';
    emailInput.value = 'admin@support.com';
    submitLogin('admin', 'admin@support.com');
  });

  loginMemberQuickBtn.addEventListener('click', () => {
    roleSelect.value = 'member';
    emailInput.value = 'alex@company.com';
    submitLogin('member', 'alex@company.com');
  });

  // Forgot password
  forgotPasswordLink.addEventListener('click', (e) => {
    e.preventDefault();
    showAlert('Password reset link has been dispatched to your email.', 'success');
  });

  // Form submit
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let role = roleSelect.value;

    if (!email || !password) {
      showAlert('Please enter both your email and password.', 'error');
      return;
    }

    // Auto-detect role from email if user typed admin
    if (email.toLowerCase().includes('admin')) {
      role = 'admin';
    }

    submitLogin(role, email);
  });

  function submitLogin(role, email) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Authenticating...';

    showAlert(`Logging in as ${role === 'admin' ? 'Administrator' : 'Member'}...`, 'success');

    if (typeof DataStore !== 'undefined') {
      DataStore.setCurrentUser({
        email: email,
        name: role === 'admin' ? 'Administrator' : 'Alex Rivera',
        role: role
      });
    }

    setTimeout(() => {
      if (role === 'admin') {
        window.location.href = 'admin-dashboard.html';
      } else {
        window.location.href = 'member-dashboard.html';
      }
    }, 600);
  }

  function showAlert(message, type) {
    alertBox.textContent = message;
    alertBox.className = `alert-box ${type}`;
    alertBox.style.display = 'block';

    setTimeout(() => {
      alertBox.style.display = 'none';
    }, 3500);
  }
});
