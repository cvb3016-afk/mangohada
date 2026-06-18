import { supabase } from "./supabaseClient.js";
import { requireAdminSession, signOut } from "./admin-auth.js";

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("ko-KR");
}

// --- 탭 전환 ---
document.querySelectorAll(".admin-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.panel).classList.add("active");
  });
});

document.getElementById("logout-btn").addEventListener("click", signOut);

// --- 문의 목록 ---
async function loadInquiries() {
  const listEl = document.getElementById("inquiry-list");
  const { data, error } = await supabase
    .from("inquiries")
    .select("id,name,title,is_answered,created_at")
    .order("created_at", { ascending: false });

  if (error || !data || data.length === 0) {
    listEl.innerHTML = `<li class="empty-state">등록된 문의가 없습니다.</li>`;
    return;
  }

  listEl.innerHTML = data
    .map((inquiry) => {
      const badge = inquiry.is_answered
        ? `<span class="badge badge-answered">답변완료</span>`
        : `<span class="badge badge-pending">대기중</span>`;
      return `
        <li class="list-item">
          <a href="inquiry-detail.html?id=${inquiry.id}">
            ${badge} ${escapeHtml(inquiry.title)} <span class="field-hint">(${escapeHtml(inquiry.name)})</span>
          </a>
          <span class="list-meta">${formatDate(inquiry.created_at)}</span>
        </li>`;
    })
    .join("");
}

// --- 공지 관리 ---
async function loadNotices() {
  const listEl = document.getElementById("notice-admin-list");
  const { data, error } = await supabase
    .from("notices")
    .select("id,title,created_at")
    .order("created_at", { ascending: false });

  if (error || !data || data.length === 0) {
    listEl.innerHTML = `<li class="empty-state">등록된 공지사항이 없습니다.</li>`;
    return;
  }

  listEl.innerHTML = data
    .map(
      (notice) => `
      <li class="list-item">
        <span>${escapeHtml(notice.title)} <span class="field-hint">${formatDate(notice.created_at)}</span></span>
        <span>
          <button class="icon-btn" data-edit="${notice.id}" data-title="${escapeHtml(notice.title)}">수정</button>
          <button class="icon-btn" data-delete="${notice.id}">삭제</button>
        </span>
      </li>`
    )
    .join("");

  listEl.querySelectorAll("[data-delete]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("이 공지사항을 삭제하시겠습니까?")) return;
      await supabase.from("notices").delete().eq("id", btn.dataset.delete);
      loadNotices();
    });
  });

  listEl.querySelectorAll("[data-edit]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const { data: notice } = await supabase
        .from("notices")
        .select("title,content")
        .eq("id", btn.dataset.edit)
        .single();
      if (!notice) return;
      noticeForm.dataset.editingId = btn.dataset.edit;
      noticeForm.title.value = notice.title;
      noticeForm.content.value = notice.content;
      noticeForm.querySelector("button[type=submit]").textContent = "공지 수정 저장";
    });
  });
}

const noticeForm = document.getElementById("notice-form");
noticeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = noticeForm.title.value.trim();
  const content = noticeForm.content.value.trim();
  if (!title || !content) return;

  const editingId = noticeForm.dataset.editingId;
  if (editingId) {
    await supabase.from("notices").update({ title, content }).eq("id", editingId);
    delete noticeForm.dataset.editingId;
    noticeForm.querySelector("button[type=submit]").textContent = "공지 등록";
  } else {
    await supabase.from("notices").insert({ title, content });
  }

  noticeForm.reset();
  loadNotices();
});

(async function init() {
  const session = await requireAdminSession();
  if (!session) return;
  loadInquiries();
  loadNotices();
})();
