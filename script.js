document.addEventListener('DOMContentLoaded', async () => {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const resetPanel = document.getElementById('resetPanel');
  const authTabLogin = document.getElementById('authTabLogin');
  const authTabRegister = document.getElementById('authTabRegister');
  const brandSubtitle = document.getElementById('brandSubtitle');

  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const togglePasswordBtn = document.getElementById('togglePassword');
  const alertBox = document.getElementById('alertBox');
  const forgotPasswordLink = document.getElementById('forgotPasswordLink');
  const submitBtn = document.getElementById('submitBtn');
  const brandTitle = document.getElementById('brandTitle');
  const themeToggleBtn = document.getElementById('themeToggleBtn');

  const demoSection = document.getElementById('demoSection');
  const loginAdminQuickBtn = document.getElementById('loginAdminQuickBtn');
  const loginMemberQuickBtn = document.getElementById('loginMemberQuickBtn');
  const quickMemberSelect = document.getElementById('quickMemberSelect');
  const quickAdminSelect = document.getElementById('quickAdminSelect');
  const tabAdminBtn = document.getElementById('tabAdminBtn');
  const tabMemberBtn = document.getElementById('tabMemberBtn');
  const adminPickerContainer = document.getElementById('adminPickerContainer');
  const memberPickerContainer = document.getElementById('memberPickerContainer');

  const requestResetTokenBtn = document.getElementById('requestResetTokenBtn');
  const resetEmailInput = document.getElementById('resetEmail');
  const resetTokenStep = document.getElementById('resetTokenStep');
  const resetTokenInput = document.getElementById('resetTokenInput');
  const resetNewPassword = document.getElementById('resetNewPassword');
  const backToLoginBtn = document.getElementById('backToLoginBtn');

  if (typeof DataStore !== 'undefined') {
    DataStore.applyTheme();
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => DataStore.toggleTheme());
    }
  }

  // Redirect automatically if an active authenticated session already exists
  try {
    const me = await ApiClient.me();
    if (me && me.user) {
      window.location.href = me.user.role === 'admin' ? 'admin-dashboard.html' : 'member-dashboard.html';
      return;
    }
  } catch {
    // Not signed in yet
  }

  // Load bootstrap config from server
  try {
    const boot = await ApiClient.getBootstrap();
    if (boot.systemName && brandTitle) {
      brandTitle.textContent = boot.systemName;
    }
    if (boot.allowMemberRegistration && authTabRegister) {
      authTabRegister.style.display = 'flex';
    }
    if (boot.enableDemoLogin && demoSection) {
      demoSection.style.display = 'block';
      if (quickAdminSelect && Array.isArray(boot.demoAdmins)) {
        quickAdminSelect.innerHTML = boot.demoAdmins.map(a =>
          `<option value="${escapeAttr(a.email)}">${escapeHtml(a.name)} (${escapeHtml(a.role)})</option>`
        ).join('');
      }
      if (quickMemberSelect && Array.isArray(boot.demoMembers)) {
        quickMemberSelect.innerHTML = boot.demoMembers.map(m =>
          `<option value="${escapeAttr(m.email)}">${escapeHtml(m.name)} (${escapeHtml(m.department)})</option>`
        ).join('');
      }
    }
  } catch (err) {
    showAlert('Unable to reach server API. Make sure the Node server is running (npm start).', 'error');
  }

  function showMode(mode) {
    loginForm.style.display = mode === 'login' ? 'block' : 'none';
    registerForm.style.display = mode === 'register' ? 'block' : 'none';
    resetPanel.style.display = mode === 'reset' ? 'block' : 'none';
    if (authTabLogin) authTabLogin.classList.toggle('active', mode === 'login');
    if (authTabRegister) authTabRegister.classList.toggle('active', mode === 'register');
    if (brandSubtitle) {
      brandSubtitle.textContent = mode === 'register'
        ? 'Create a new member account'
        : (mode === 'reset' ? 'Reset your account password' : 'Sign in to your support dashboard');
    }
  }

  if (authTabLogin) authTabLogin.addEventListener('click', () => showMode('login'));
  if (authTabRegister) authTabRegister.addEventListener('click', () => showMode('register'));

  if (tabAdminBtn && tabMemberBtn) {
    tabAdminBtn.addEventListener('click', () => {
      tabAdminBtn.classList.add('active');
      tabMemberBtn.classList.remove('active');
      adminPickerContainer.style.display = 'block';
      memberPickerContainer.style.display = 'none';
    });
    tabMemberBtn.addEventListener('click', () => {
      tabMemberBtn.classList.add('active');
      tabAdminBtn.classList.remove('active');
      memberPickerContainer.style.display = 'block';
      adminPickerContainer.style.display = 'none';
    });
  }

  if (togglePasswordBtn) {
    togglePasswordBtn.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      togglePasswordBtn.textContent = isPassword ? '🙈' : '👁️';
    });
  }

  async function performLogin(email, password) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Authenticating...';
    try {
      const data = await ApiClient.login(email, password);
      const user = data.user;
      showAlert(`Welcome back, ${user.name} (${user.title})! Redirecting...`, 'success');
      setTimeout(() => {
        window.location.href = user.role === 'admin' ? 'admin-dashboard.html' : 'member-dashboard.html';
      }, 350);
    } catch (err) {
      showAlert(err.message || 'Authentication failed.', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In to Dashboard';
    }
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email || !password) {
      showAlert('Please enter both email and password.', 'error');
      return;
    }
    performLogin(email, password);
  });

  if (loginAdminQuickBtn) {
    loginAdminQuickBtn.addEventListener('click', () => {
      const email = quickAdminSelect && quickAdminSelect.value ? quickAdminSelect.value : 'hamzadul@support.com';
      emailInput.value = email;
      passwordInput.value = 'admin123';
      performLogin(email, 'admin123');
    });
  }

  if (loginMemberQuickBtn) {
    loginMemberQuickBtn.addEventListener('click', () => {
      const email = quickMemberSelect && quickMemberSelect.value ? quickMemberSelect.value : 'alex@company.com';
      emailInput.value = email;
      passwordInput.value = 'password123';
      performLogin(email, 'password123');
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('registerSubmitBtn');
      btn.disabled = true;
      btn.textContent = 'Creating account...';
      try {
        await ApiClient.register({
          name: document.getElementById('regName').value.trim(),
          email: document.getElementById('regEmail').value.trim(),
          department: document.getElementById('regDepartment').value.trim(),
          password: document.getElementById('regPassword').value
        });
        showAlert('Account created! Redirecting to Member Portal...', 'success');
        setTimeout(() => {
          window.location.href = 'member-dashboard.html';
        }, 400);
      } catch (err) {
        showAlert(err.message || 'Registration failed.', 'error');
        btn.disabled = false;
        btn.textContent = 'Create Member Account';
      }
    });
  }

  if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener('click', (e) => {
      e.preventDefault();
      if (resetEmailInput && emailInput.value) {
        resetEmailInput.value = emailInput.value.trim();
      }
      showMode('reset');
    });
  }

  if (backToLoginBtn) {
    backToLoginBtn.addEventListener('click', () => showMode('login'));
  }

  if (requestResetTokenBtn) {
    requestResetTokenBtn.addEventListener('click', async () => {
      const email = resetEmailInput.value.trim();
      if (!email) {
        showAlert('Please enter your account email first.', 'error');
        return;
      }
      try {
        const res = await ApiClient.forgotPassword(email);
        resetTokenStep.style.display = 'block';
        if (res.devResetToken) {
          resetTokenInput.value = res.devResetToken;
          showAlert('Reset token generated (dev preview pre-filled below).', 'success');
        } else {
          showAlert(res.message, 'success');
        }
      } catch (err) {
        showAlert(err.message || 'Could not initiate password reset.', 'error');
      }
    });
  }

  if (resetPanel) {
    resetPanel.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await ApiClient.resetPassword(resetTokenInput.value.trim(), resetNewPassword.value);
        showAlert(res.message || 'Password updated. Please sign in.', 'success');
        showMode('login');
      } catch (err) {
        showAlert(err.message || 'Failed to reset password.', 'error');
      }
    });
  }

  function showAlert(message, type) {
    alertBox.textContent = message;
    alertBox.className = `alert-box ${type}`;
    alertBox.style.display = 'block';
    setTimeout(() => {
      alertBox.style.display = 'none';
    }, 4500);
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[m]);
  }
  function escapeAttr(str) {
    return escapeHtml(str);
  }
});
