import { redirect } from "next/navigation";
import { createClient, getMe } from "@/lib/supabase/server";
// Eski yönetim paneli de iki adımlı doğrulama ister (veritabanı kuralları da aynısını uygular).
export default async function L({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  if (me?.role !== "yonetim") redirect("/panel");
  const { data: aal } = await (await createClient()).auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") redirect("/panel/guvenlik?sonra=/panel/yonetim/ogrenciler");
  return <>{children}</>;
}
