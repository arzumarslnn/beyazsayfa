import Link from "next/link";
import { getMe } from "@/lib/supabase/server";
import ActionForm from "@/components/ActionForm";
import { acceptInvite } from "@/app/platform-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Veli daveti", robots: { index: false } };

export default async function Davet({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const me = await getMe();
  return (
    <section className="wrap max-w-xl py-16">
      <h1 className="text-3xl md:text-4xl">Veli daveti</h1>
      <p className="mt-3 text-lg text-muted">Bu bağlantı size özeldir, tek kullanımlıktır ve kısa süre geçerlidir. Davetin gönderildiği e-posta adresiyle giriş yapmanız gerekir.</p>
      {!me ? (
        <div className="mt-8 flex flex-wrap gap-3">
          <Link className="btn-primary" href={`/giris?sonra=/davet/${encodeURIComponent(token)}`}>Giriş yap</Link>
          <Link className="btn-ghost" href={`/kayit?rol=veli&sonra=/davet/${encodeURIComponent(token)}`}>Veli hesabı aç</Link>
        </div>
      ) : (
        <div className="mt-8 rounded-3xl bg-paper p-6">
          <p className="mb-4 font-semibold">Giriş yapılan hesap: {me.email}</p>
          <p className="mb-4 text-sm text-muted">Davet başka bir e-posta adresine gönderildiyse çıkış yapıp o adresle giriş yapın.</p>
          <ActionForm action={acceptInvite} submit="Daveti kabul et">
            <input type="hidden" name="token" value={token} />
          </ActionForm>
        </div>
      )}
    </section>
  );
}
