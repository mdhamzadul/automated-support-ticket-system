document.addEventListener('DOMContentLoaded', async () => {
  const loginForm = document.getElementById('loginForm');
  const roleSelect = document.getElementById('roleSelect');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const togglePasswordBtn = document.getElementById('togglePassword');
  const rememberMeCheckbox = document.getElementById('rememberMe');
  const alertBox = document.getElementById('alertBox');
  const forgotPasswordLink = document.getElementById('forgotPasswordLink');
  const contactSupportLink = document.getElementById('contactSupportLink');
  const submitBtn = document.getElementById('submitBtn');
  const brandTitle = document.getElementById('brandTitle');

  const loginAdminQuickBtn = document.getElementById('loginAdminQuickBtn');
  const loginMemberQuickBtn = document.getElementById('loginMemberQuickBtn');
  const quickMemberSelect = document.getElementById('quickMemberSelect');
  const themeToggleBtn = document.getElementById('themeToggleBtn');

  const REMEMBERED_KEY = 'support_remembered_email';

  function populateMembersDropdown() {
    if (!quickMemberSelect || typeof DataStore === 'undefined') return;
    const members = DataStore.getMembers();
    quickMemberSelect.innerHTML = members.map(m =>
      `<option value="${m.email}">${m.name} (${m.department}) - ${m.email}</option>`
    ).join('');
  }

  // Load configured brand title, theme, and members (and sync from backend if running)
  if (typeof DataStore !== 'undefined') {
    DataStore.applyTheme();
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => DataStore.toggleTheme());
    }

    await DataStore.syncPublicInfo();

    const settings = DataStore.getSettings();
    if (settings && settings.systemName) {
      brandTitle.textContent = settings.systemName;
    }

    if (quickMemberSelect) {
      populateMembersDropdown();
      quickMemberSelect.addEventListener('change', () => {
        roleSelect.value = 'member';
        emailInput.value = quickMemberSelect.value;
        const matched = DataStore.findMemberByEmail(quickMemberSelect.value);
        passwordInput.value = (matched && matched.password) ? matched.password : 'password123';
      });
    }

    // Load remembered email if present
    const savedEmail = localStorage.getItem(REMEMBERED_KEY);
    if (savedEmail) {
      emailInput.value = savedEmail;
      if (savedEmail.toLowerCase().includes('admin')) {
        roleSelect.value = 'admin';
        passwordInput.value = 'admin123';
      } else {
        roleSelect.value = 'member';
        const matched = DataStore.findMemberByEmail(savedEmail);
        if (matched && matched.password) {
          passwordInput.value = matched.password;
        }
      }
    }
  }

  // Update default email & demo password when role changes
  roleSelect.addEventListener('change', () => {
    if (roleSelect.value === 'admin') {
      emailInput.value = 'admin@support.com';
      if (passwordInput.value === 'password123' || !passwordInput.value) {
        passwordInput.value = 'admin123';
      }
    } else {
      const targetEmail = quickMemberSelect && quickMemberSelect.value ? quickMemberSelect.value : 'alex@company.com';
      emailInput.value = targetEmail;
      if (passwordInput.value === 'admin123' || !passwordInput.value) {
        const matched = typeof DataStore !== 'undefined' ? DataStore.findMemberByEmail(targetEmail) : null;
        passwordInput.value = (matched && matched.password) ? matched.password : 'password123';
      }
    }
  });

  // Toggle password visibility
  togglePasswordBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    togglePasswordBtn.textContent = isPassword ? '🙈' : '👁️';
  });

  // Quick 1-click access
  loginAdminQuickBtn.addEventListener('click', async () => {
    roleSelect.value = 'admin';
    emailInput.value = 'admin@support.com';
    passwordInput.value = 'admin123';
    await performLogin({ email: 'admin@support.com', password: 'admin123', role: 'admin', isQuickDemo: true });
  });

  loginMemberQuickBtn.addEventListener('click', async () => {
    roleSelect.value = 'member';
    const selectedEmail = quickMemberSelect && quickMemberSelect.value ? quickMemberSelect.value : 'alex@company.com';
    emailInput.value = selectedEmail;
    await performLogin({ email: selectedEmail, password: 'password123', role: 'member', isQuickDemo: true });
  });

  // Forgot password
  forgotPasswordLink.addEventListener('click', (e) => {
    e.preventDefault();
    const targetEmail = emailInput.value.trim() || 'your registered email';
    showAlert(`Password reset instructions sent to ${targetEmail}. (Demo: password123 / admin123)`, 'success');
  });

  // Contact Support link
  if (contactSupportLink) {
    contactSupportLink.addEventListener('click', (e) => {
      e.preventDefault();
      const supportEmail = (typeof DataStore !== 'undefined' && DataStore.getSettings().supportEmail) || 'support@company.com';
      showAlert(`Need assistance? Contact ${supportEmail}`, 'success');
    });
  }

  // Form submit with backend API authentication
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const role = roleSelect.value;

    if (!email || !password) {
      showAlert('Please enter both your email and password.', 'error');
      return;
    }

    await performLogin({ email, password, role, isQuickDemo: false });
  });

  async function performLogin({ email, password, role, isQuickDemo }) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Authenticating...';

    if (typeof DataStore !== 'undefined' && typeof DataStore.loginWithApi === 'function') {
      const result = await DataStore.loginWithApi({ email, password, role, isQuickDemo });
      if (result.error) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In to Dashboard';
        showAlert(result.error, 'error');
        return;
      }

      if (!isQuickDemo) {
        if (rememberMeCheckbox && rememberMeCheckbox.checked) {
          localStorage.setItem(REMEMBERED_KEY, result.user.email);
        } else {
          localStorage.removeItem(REMEMBERED_KEY);
        }
      }

      redirectAfterLogin(result.user);
      return;
    }

    redirectAfterLogin({ email, name: role === 'admin' ? 'Administrator' : email.split('@')[0], role });
  }

  function redirectAfterLogin(user) {
    showAlert(`Logging in as ${user.role === 'admin' ? 'Administrator' : user.name}...`, 'success');
    setTimeout(() => {
      if (user.role === 'admin') {
        window.location.href = 'admin-dashboard.html';
      } else {
        window.location.href = 'member-dashboard.html';
      }
    }, 450);
  }

  function showAlert(message, type) {
    alertBox.textContent = message;
    alertBox.className = `alert-box ${type}`;
    alertBox.style.display = 'block';

    setTimeout(() => {
      alertBox.style.display = 'none';
    }, 4000);
  }
});
