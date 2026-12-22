import { createServerClient } from "@supabase/ssr";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            /* Server Component içinden çağrıldığında yok sayılır; middleware oturumu yeniler */
          }
        },
      },
    }
  );
}

/** Sadece sunucuda: RLS'i aşan yönetici istemcisi (ödeme onayı için). */
export function createServiceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
}

export type Role = "ogrenci" | "veli" | "yonetim";
export type Profile = {
  id: string;
  role: Role;
  full_name: string;
  email: string;
  phone: string | null;
  grade: string | null;
  notify: "eposta" | "whatsapp" | "ikisi";
  parent_id: string | null;
};

/** Giriş yapmış kullanıcının profili (istek başına bir kez okunur). */
export const getMe = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("id,role,full_name,email,phone,grade,notify,parent_id,created_at").eq("id", user.id).single();
  return (data as Profile) ?? null;
});

/** Kullanıcının ek rolleri (yönetici, koç). Rol yetkisi her istekte veritabanından okunur. */
export const getRoles = cache(async (): Promise<{ admin: boolean; coach: boolean }> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { admin: false, coach: false };
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  const r = new Set((data ?? []).map((x) => x.role));
  return { admin: r.has("admin"), coach: r.has("coach") };
});

/** Koç/yönetici sayfaları için: iki adımlı doğrulama yapılmamışsa güvenlik sayfasına gönderir. */
export async function requireStaff(kind: "admin" | "coach", back: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/giris?sonra=${encodeURIComponent(back)}`);
  const { data: rows } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  const has = (rows ?? []).some((r) => r.role === kind);
  if (!has) redirect("/panel");
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") redirect(`/panel/guvenlik?sonra=${encodeURIComponent(back)}`);
  return { supabase, userId: user.id };
}
