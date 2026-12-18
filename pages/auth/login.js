const email = document.querySelector("#email");
const password = document.querySelector("#password");
const rememberMe = document.querySelector("#rememberMe");

const checkEmail = () => {
  const savedEmail = localStorage.users.map((user) => {
    const userEmail = user.filter(email);
    return userEmail;
  });
  if (email !== savedEmail) {
  }
};
