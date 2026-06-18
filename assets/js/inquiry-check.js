import { supabase } from "./supabaseClient.js";

const form = document.getElementById("check-form");
const messageEl = document.getElementById("form-message");
const resultEl = document.getElementById("result");

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("ko-KR");
}

function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = `form-message ${type}`;
}

function renderResult(inquiry) {
  const statusBadge = inquiry.is_answered
    ? `<span class="badge badge-answered">답변 완료</span>`
    : `<span class="badge badge-pending">답변 대기중</span>`;

  resultEl.innerHTML = `
    <div class="detail-card" style="margin-top: 24px;">
      <div style="margin-bottom: 12px;">${statusBadge}</div>
      <h2>${escapeHtml(inquiry.title)}</h2>
      <div class="detail-meta">${formatDate(inquiry.created_at)}</div>
      <div class="detail-content">${escapeHtml(inquiry.content)}</div>
      ${
        inquiry.is_answered
          ? `<div class="answer-box">
               <h4>관리자 답변</h4>
               <div class="detail-content">${escapeHtml(inquiry.answer)}</div>
             </div>`
          : `<div class="answer-box"><h4>아직 답변이 등록되지 않았습니다.</h4></div>`
      }
    </div>
  `;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  resultEl.innerHTML = "";

  const name = form.name.value.trim();
  const password = form.password.value;

  if (!name || !password) {
    showMessage("이름과 비밀번호를 입력해주세요.", "error");
    return;
  }

  const { data, error } = await supabase.rpc("get_inquiry_by_credentials", {
    p_name: name,
    p_password: password,
  });

  if (error || !data || data.length === 0) {
    showMessage("일치하는 문의 내역을 찾을 수 없습니다.", "error");
    return;
  }

  messageEl.className = "form-message hidden";
  renderResult(data[0]);
});
