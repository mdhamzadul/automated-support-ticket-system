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
  const quickMemberSelect = document.getElementById('quickMemberSelect');
  const quickAdminSelect = document.getElementById('quickAdminSelect');
  const tabAdminBtn = document.getElementById('tabAdminBtn');
  const tabMemberBtn = document.getElementById('tabMemberBtn');
  const adminPickerContainer = document.getElementById('adminPickerContainer');
  const memberPickerContainer = document.getElementById('memberPickerContainer');
  const themeToggleBtn = document.getElementById('themeToggleBtn');

  // Load configured brand title, theme, admins, and members if set
  if (typeof DataStore !== 'undefined') {
    DataStore.applyTheme();
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => DataStore.toggleTheme());
    }
    const settings = DataStore.getSettings();
    if (settings && settings.systemName) {
      brandTitle.textContent = settings.systemName;
    }

    // Populate Admins
    if (quickAdminSelect) {
      const admins = DataStore.getAdmins();
      quickAdminSelect.innerHTML = admins.map(a =>
        `<option value="${a.email}">${a.name} (${a.role}) - ${a.specialty}</option>`
      ).join('');

      quickAdminSelect.addEventListener('change', () => {
        roleSelect.value = 'admin';
        emailInput.value = quickAdminSelect.value;
      });
    }

    // Populate Members
    if (quickMemberSelect) {
      const members = DataStore.getMembers();
      quickMemberSelect.innerHTML = members.map(m =>
        `<option value="${m.email}">${m.name} (${m.department}) - ${m.email}</option>`
      ).join('');

      quickMemberSelect.addEventListener('change', () => {
        roleSelect.value = 'member';
        emailInput.value = quickMemberSelect.value;
      });
    }

    // Role Tab Switching on Login Page
    function showAdminTab() {
      if (tabAdminBtn) tabAdminBtn.classList.add('active');
      if (tabMemberBtn) tabMemberBtn.classList.remove('active');
      if (adminPickerContainer) adminPickerContainer.style.display = 'block';
      if (memberPickerContainer) memberPickerContainer.style.display = 'none';
      roleSelect.value = 'admin';
      emailInput.value = quickAdminSelect && quickAdminSelect.value ? quickAdminSelect.value : 'hamzadul@support.com';
    }

    function showMemberTab() {
      if (tabMemberBtn) tabMemberBtn.classList.add('active');
      if (tabAdminBtn) tabAdminBtn.classList.remove('active');
      if (memberPickerContainer) memberPickerContainer.style.display = 'block';
      if (adminPickerContainer) adminPickerContainer.style.display = 'none';
      roleSelect.value = 'member';
      emailInput.value = quickMemberSelect && quickMemberSelect.value ? quickMemberSelect.value : 'alex@company.com';
    }

    if (tabAdminBtn) tabAdminBtn.addEventListener('click', showAdminTab);
    if (tabMemberBtn) tabMemberBtn.addEventListener('click', showMemberTab);

    // Initial default sync
    if (roleSelect.value === 'admin') {
      showAdminTab();
    } else {
      // Keep admin tab as first view or member
      if (quickAdminSelect && quickAdminSelect.value) {
        emailInput.value = quickAdminSelect.value;
        roleSelect.value = 'admin';
      }
    }
  }

  // Update default email when role changes manually
  roleSelect.addEventListener('change', () => {
    if (roleSelect.value === 'admin') {
      if (tabAdminBtn && tabMemberBtn) {
        tabAdminBtn.classList.add('active');
        tabMemberBtn.classList.remove('active');
        if (adminPickerContainer) adminPickerContainer.style.display = 'block';
        if (memberPickerContainer) memberPickerContainer.style.display = 'none';
      }
      emailInput.value = quickAdminSelect && quickAdminSelect.value ? quickAdminSelect.value : 'hamzadul@support.com';
    } else {
      if (tabAdminBtn && tabMemberBtn) {
        tabMemberBtn.classList.add('active');
        tabAdminBtn.classList.remove('active');
        if (memberPickerContainer) memberPickerContainer.style.display = 'block';
        if (adminPickerContainer) adminPickerContainer.style.display = 'none';
      }
      emailInput.value = quickMemberSelect && quickMemberSelect.value ? quickMemberSelect.value : 'alex@company.com';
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
    const selectedEmail = quickAdminSelect && quickAdminSelect.value ? quickAdminSelect.value : 'hamzadul@support.com';
    emailInput.value = selectedEmail;
    submitLogin('admin', selectedEmail);
  });

  loginMemberQuickBtn.addEventListener('click', () => {
    roleSelect.value = 'member';
    const selectedEmail = quickMemberSelect && quickMemberSelect.value ? quickMemberSelect.value : 'alex@company.com';
    emailInput.value = selectedEmail;
    submitLogin('member', selectedEmail);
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

    // Auto-detect role from email if user typed admin email or matched admin list
    if (typeof DataStore !== 'undefined') {
      const isAdminMatch = DataStore.findAdminByEmail(email);
      if (isAdminMatch || email.toLowerCase().includes('admin')) {
        role = 'admin';
      }
    }

    submitLogin(role, email);
  });

  function submitLogin(role, email) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Authenticating...';

    let userName = 'Administrator';
    let userTitle = 'Super Admin';
    let userAvatar = 'AD';
    let userBg = '#fee2e2';
    let userColor = '#991b1b';

    if (role === 'admin' && typeof DataStore !== 'undefined') {
      const matchedAdmin = DataStore.findAdminByEmail(email);
      if (matchedAdmin) {
        userName = matchedAdmin.name;
        userTitle = matchedAdmin.role;
        userAvatar = matchedAdmin.avatar || 'AD';
        userBg = matchedAdmin.bg || '#fee2e2';
        userColor = matchedAdmin.color || '#991b1b';
      } else {
        userName = 'Md Hamzadul Islam';
        userTitle = 'Super Admin';
        userAvatar = 'HI';
      }
    } else if (role !== 'admin' && typeof DataStore !== 'undefined') {
      const matchedMember = DataStore.findMemberByEmail(email);
      if (matchedMember) {
        userName = matchedMember.name;
        userTitle = matchedMember.role;
      } else {
        const prefix = email.split('@')[0];
        userName = prefix.charAt(0).toUpperCase() + prefix.slice(1);
        userTitle = 'Member';
      }
    }

    showAlert(`Logging in as ${userName} (${userTitle})...`, 'success');

    if (typeof DataStore !== 'undefined') {
      DataStore.setCurrentUser({
        email: email,
        name: userName,
        role: role,
        title: userTitle,
        avatar: userAvatar,
        bg: userBg,
        color: userColor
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
