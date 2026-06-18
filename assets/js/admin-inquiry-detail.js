import { supabase } from "./supabaseClient.js";
import { requireAdminSession } from "./admin-auth.js";

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("ko-KR");
}

const detailEl = document.getElementById("inquiry-detail");
const answerForm = document.getElementById("answer-form");
const messageEl = document.getElementById("form-message");

const id = new URLSearchParams(window.location.search).get("id");

async function loadInquiry() {
  if (!id) {
    detailEl.innerHTML = `<div class="empty-state">잘못된 접근입니다.</div>`;
    answerForm.classList.add("hidden");
    return;
  }

  const { data, error } = await supabase
    .from("inquiries")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    detailEl.innerHTML = `<div class="empty-state">문의를 찾을 수 없습니다.</div>`;
    answerForm.classList.add("hidden");
    return;
  }

  const badge = data.is_answered
    ? `<span class="badge badge-answered">답변완료</span>`
    : `<span class="badge badge-pending">대기중</span>`;

  detailEl.innerHTML = `
    <div style="margin-bottom: 12px;">${badge}</div>
    <h2>${escapeHtml(data.title)}</h2>
    <div class="detail-meta">
      ${escapeHtml(data.name)} / ${escapeHtml(data.phone)} / ${formatDate(data.created_at)}
    </div>
    <div class="detail-content">${escapeHtml(data.content)}</div>
  `;

  answerForm.answer.value = data.answer || "";
}

answerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const answer = answerForm.answer.value.trim();
  if (!answer) return;

  const { error } = await supabase
    .from("inquiries")
    .update({ answer, is_answered: true, answered_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    messageEl.textContent = "답변 저장에 실패했습니다.";
    messageEl.className = "form-message error";
    return;
  }

  messageEl.textContent = "답변이 저장되었습니다.";
  messageEl.className = "form-message success";
  loadInquiry();
});

(async function init() {
  const session = await requireAdminSession();
  if (!session) return;
  loadInquiry();
})();
