import { signIn } from "./admin-auth.js";

const form = document.getElementById("login-form");
const messageEl = document.getElementById("form-message");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = form.email.value.trim();
  const password = form.password.value;

  const { error } = await signIn(email, password);
  if (error) {
    messageEl.textContent = "로그인 실패. 이메일/비밀번호를 확인해주세요.";
    messageEl.className = "form-message error";
    return;
  }

  window.location.href = "dashboard.html";
});
