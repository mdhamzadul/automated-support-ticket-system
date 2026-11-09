document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const togglePasswordBtn = document.getElementById('togglePassword');
  const alertBox = document.getElementById('alertBox');
  const demoFillBtn = document.getElementById('demoFillBtn');
  const forgotPasswordLink = document.getElementById('forgotPasswordLink');
  const submitBtn = document.getElementById('submitBtn');

  // Toggle password visibility
  togglePasswordBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    togglePasswordBtn.textContent = isPassword ? '🙈' : '👁️';
  });

  // Auto-fill demo account for instant testing
  demoFillBtn.addEventListener('click', () => {
    emailInput.value = 'admin@support.com';
    passwordInput.value = 'support123';
    showAlert('Demo credentials filled!', 'success');
  });

  // Forgot password handler
  forgotPasswordLink.addEventListener('click', (e) => {
    e.preventDefault();
    showAlert('Password reset link will be sent to your registered email.', 'success');
  });

  // Handle form submission
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      showAlert('Please enter both your email/username and password.', 'error');
      return;
    }

    // Visual loading state
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    setTimeout(() => {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';

      // Simple mock authentication
      showAlert(`Welcome back, ${email}! Login successful.`, 'success');
    }, 700);
  });

  function showAlert(message, type) {
    alertBox.textContent = message;
    alertBox.className = `alert-box ${type}`;
    alertBox.style.display = 'block';

    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      alertBox.style.display = 'none';
    }, 4000);
  }
});
