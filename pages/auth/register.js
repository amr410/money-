// Selecting Elements
const name = document.querySelector("#fullName");
const email = document.querySelector("#email");
const password = document.querySelector("#password");
const confirmPassword = document.querySelector("#confirmPassword");

const registerForm = document.querySelector("#registerForm");

// Email Validation
const emailConfirmation = () => {
  if (email.value.length > 254) return false;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  return emailRegex.test(email.value.trim());
};

// Password Confirmation
const passConfirmation = () => {
  if (password.value !== confirmPassword.value) {
    confirmPassword.setCustomValidity("Passwords do not match");
    return false;
  }

  confirmPassword.setCustomValidity("");
  return true;
};

// Register Function
const register = () => {
  const users = JSON.parse(localStorage.getItem("users")) || [];

  const newEmail = email.value.trim().toLowerCase();

  // Check if email already exists
  const emailExists = users.some((user) => user.email === newEmail);

  if (emailExists) {
    alert("This email is already registered!");
    return false;
  }

  // Create new user
  const newUser = {
    id: Date.now(),
    name: name.value.trim(),
    email: newEmail,
    password: password.value,
  };

  // Save user
  users.push(newUser);

  localStorage.setItem("users", JSON.stringify(users));

  alert("Account created successfully!");

  registerForm.reset();

  // Redirect to Login
  window.location.href = "login.html";

  return true;
};

// Form Submission
registerForm.addEventListener("submit", (e) => {
  e.preventDefault();

  if (!emailConfirmation()) {
    alert("Please enter a valid email address.");
    return;
  }

  if (!passConfirmation()) {
    return;
  }

  register();
});
