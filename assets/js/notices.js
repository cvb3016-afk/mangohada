import { supabase } from "./supabaseClient.js";

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

async function renderNoticeList() {
  const listEl = document.getElementById("notice-list");
  if (!listEl) return;

  const { data, error } = await supabase
    .from("notices")
    .select("id,title,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    listEl.innerHTML = `<li class="empty-state">공지사항을 불러오지 못했습니다.</li>`;
    return;
  }

  if (!data || data.length === 0) {
    listEl.innerHTML = `<li class="empty-state">등록된 공지사항이 없습니다.</li>`;
    return;
  }

  listEl.innerHTML = data
    .map(
      (notice) => `
      <li class="list-item">
        <a href="notice-detail.html?id=${notice.id}">${escapeHtml(notice.title)}</a>
        <span class="list-meta">${formatDate(notice.created_at)}</span>
      </li>`
    )
    .join("");
}

async function renderNoticeDetail() {
  const detailEl = document.getElementById("notice-detail");
  if (!detailEl) return;

  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) {
    detailEl.innerHTML = `<div class="empty-state">잘못된 접근입니다.</div>`;
    return;
  }

  const { data, error } = await supabase
    .from("notices")
    .select("title,content,created_at")
    .eq("id", id)
    .single();

  if (error || !data) {
    detailEl.innerHTML = `<div class="empty-state">공지를 찾을 수 없습니다.</div>`;
    return;
  }

  detailEl.innerHTML = `
    <h2>${escapeHtml(data.title)}</h2>
    <div class="detail-meta">${formatDate(data.created_at)}</div>
    <div class="detail-content">${escapeHtml(data.content)}</div>
  `;
}

renderNoticeList();
renderNoticeDetail();
