document.addEventListener('DOMContentLoaded', async () => {
  const registerForm = document.getElementById('registerForm');
  const regName = document.getElementById('regName');
  const regEmail = document.getElementById('regEmail');
  const regDepartment = document.getElementById('regDepartment');
  const regRole = document.getElementById('regRole');
  const regPassword = document.getElementById('regPassword');
  const regConfirmPassword = document.getElementById('regConfirmPassword');
  const regTerms = document.getElementById('regTerms');
  const regSubmitBtn = document.getElementById('regSubmitBtn');

  const toggleRegPassword = document.getElementById('toggleRegPassword');
  const toggleRegConfirmPassword = document.getElementById('toggleRegConfirmPassword');
  const strengthMeter = document.getElementById('strengthMeter');
  const strengthBarFill = document.getElementById('strengthBarFill');
  const strengthText = document.getElementById('strengthText');

  const alertBox = document.getElementById('alertBox');
  const registrationDisabledNotice = document.getElementById('registrationDisabledNotice');
  const contactSupportLink = document.getElementById('contactSupportLink');
  const brandTitle = document.getElementById('brandTitle');
  const themeToggleBtn = document.getElementById('themeToggleBtn');

  // Initialize theme, brand title & registration settings from backend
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

    if (settings && settings.allowMemberRegistration === false) {
      if (registrationDisabledNotice) registrationDisabledNotice.style.display = 'flex';
      if (registerForm) {
        Array.from(registerForm.elements).forEach(el => {
          el.disabled = true;
        });
      }
    }
  }

  // Toggle password visibility helpers
  function bindToggle(btn, input) {
    if (!btn || !input) return;
    btn.addEventListener('click', () => {
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.textContent = isPassword ? '🙈' : '👁️';
    });
  }

  bindToggle(toggleRegPassword, regPassword);
  bindToggle(toggleRegConfirmPassword, regConfirmPassword);

  // Live password strength indicator
  if (regPassword && strengthMeter && strengthBarFill && strengthText) {
    regPassword.addEventListener('input', () => {
      const val = regPassword.value;
      if (!val) {
        strengthMeter.style.display = 'none';
        return;
      }
      strengthMeter.style.display = 'block';

      let score = 0;
      if (val.length >= 6) score += 1;
      if (val.length >= 10) score += 1;
      if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 1;
      if (/[0-9]/.test(val)) score += 1;
      if (/[^A-Za-z0-9]/.test(val)) score += 1;

      const levels = [
        { width: '25%', color: '#ef4444', label: 'Weak' },
        { width: '50%', color: '#f59e0b', label: 'Fair' },
        { width: '75%', color: '#3b82f6', label: 'Good' },
        { width: '100%', color: '#10b981', label: 'Strong' }
      ];

      const idx = Math.min(3, Math.max(0, score - 1));
      const level = levels[idx];
      strengthBarFill.style.width = level.width;
      strengthBarFill.style.backgroundColor = level.color;
      strengthText.textContent = level.label;
      strengthText.style.color = level.color;
    });
  }

  // Contact Support link
  if (contactSupportLink) {
    contactSupportLink.addEventListener('click', (e) => {
      e.preventDefault();
      const supportEmail = (typeof DataStore !== 'undefined' && DataStore.getSettings().supportEmail) || 'support@company.com';
      showAlert(`Need assistance? Contact ${supportEmail}`, 'success');
    });
  }

  // Form Submit
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = regName.value.trim();
      const email = regEmail.value.trim();
      const department = regDepartment.value;
      const role = regRole.value;
      const password = regPassword.value;
      const confirmPassword = regConfirmPassword.value;

      if (!name || name.length < 2) {
        showAlert('Please enter your full name (at least 2 characters).', 'error');
        return;
      }

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showAlert('Please enter a valid work email address.', 'error');
        return;
      }

      if (password.length < 6) {
        showAlert('Password must be at least 6 characters long.', 'error');
        return;
      }

      if (password !== confirmPassword) {
        showAlert('Passwords do not match. Please re-enter carefully.', 'error');
        return;
      }

      if (regTerms && !regTerms.checked) {
        showAlert('Please agree to the Support Desk Terms & SLA Policy.', 'error');
        return;
      }

      regSubmitBtn.disabled = true;
      regSubmitBtn.textContent = 'Creating Account...';

      const result = await DataStore.registerWithApi({
        name,
        email,
        department,
        role,
        password
      });

      if (result.error) {
        regSubmitBtn.disabled = false;
        regSubmitBtn.textContent = 'Create Member Account';
        showAlert(result.error, 'error');
        return;
      }

      const member = result.member;
      showAlert(`Welcome, ${member.name}! Account created successfully. Redirecting to dashboard...`, 'success');

      setTimeout(() => {
        window.location.href = 'member-dashboard.html';
      }, 750);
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
});
