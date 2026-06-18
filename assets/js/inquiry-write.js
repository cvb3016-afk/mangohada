import { supabase } from "./supabaseClient.js";

const form = document.getElementById("inquiry-form");
const messageEl = document.getElementById("form-message");
const submitBtn = document.getElementById("submit-btn");

function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = `form-message ${type}`;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = form.name.value.trim();
  const phone = form.phone.value.trim();
  const password = form.password.value;
  const title = form.title.value.trim();
  const content = form.content.value.trim();

  if (!name || !phone || !title || !content) {
    showMessage("모든 항목을 입력해주세요.", "error");
    return;
  }
  if (password.length < 4) {
    showMessage("비밀번호는 4자리 이상 입력해주세요.", "error");
    return;
  }

  submitBtn.disabled = true;
  const { error } = await supabase.rpc("submit_inquiry", {
    p_name: name,
    p_phone: phone,
    p_password: password,
    p_title: title,
    p_content: content,
  });
  submitBtn.disabled = false;

  if (error) {
    showMessage("문의 등록에 실패했습니다. 다시 시도해주세요.", "error");
    return;
  }

  form.reset();
  showMessage(
    "문의가 등록되었습니다. 입력하신 이름과 비밀번호로 답변을 확인하실 수 있습니다.",
    "success"
  );
});
