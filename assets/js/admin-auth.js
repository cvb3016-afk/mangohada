import { supabase } from "./supabaseClient.js";

// 실제 접근 제어는 Supabase RLS(is_admin())가 담당합니다.
// 여기서의 세션 체크는 비로그인 사용자를 로그인 페이지로 보내는 UX 편의 기능일 뿐입니다.
export async function requireAdminSession() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    window.location.href = "login.html";
    return null;
  }
  return data.session;
}

export async function signIn(email, password) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signOut() {
  await supabase.auth.signOut();
  window.location.href = "login.html";
}
