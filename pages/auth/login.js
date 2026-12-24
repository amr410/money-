const email = document.querySelector("#email");
const password = document.querySelector("#password");
const rememberMe = document.querySelector("#rememberMe");
const error = document.querySelector("#message");
const loginForm = document.querySelector("#loginForm");
const loginBtn = document.querySelector("#loginBtn");

const allUsers = JSON.parse(localStorage.getItem("users")) || [];

const checkEmail = () => {
  if (!email.value.trim()) {
    error.textContent = "Email is required";
    return null;
  }

  const savedUser = allUsers.find(
    (user) => user.email === email.value.trim().toLowerCase(),
  );

  if (!savedUser) {
    error.textContent = "User doesn't exist";
    return null;
  }

  return savedUser;
};

const checkPassword = (savedUser) => {
  if (!password.value) {
    error.textContent = "Password is required";
    return false;
  }

  if (password.value !== savedUser.password) {
    error.textContent = "Incorrect password";
    return false;
  }

  return true;
};

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();

  error.textContent = "";

  const savedUser = checkEmail();

  if (!savedUser) return;

  const isPasswordCorrect = checkPassword(savedUser);

  if (!isPasswordCorrect) return;

  // Save current logged-in user
  const currentUser = {
    id: savedUser.id,
    name: savedUser.name,
    email: savedUser.email,
  };

  localStorage.setItem("currentUser", JSON.stringify(currentUser));

  alert("Login successful!");

  window.location.href = "../dashboard.html";
});
