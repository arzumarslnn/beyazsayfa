/** Yönlendirme hedefini yalnızca site içi bir yola izin verecek şekilde temizler (açık yönlendirmeyi önler). */
export function safePath(v: string | null | undefined, fallback = "/panel") {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.includes("\\") || /[\u0000-\u001f]/.test(v)) return fallback;
  return v;
}
