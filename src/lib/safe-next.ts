export function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") ||
      value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return "/home";
  try {
    const base = new URL("https://our-awards.invalid");
    const next = new URL(value, base);
    return next.origin === base.origin ? next.pathname + next.search + next.hash : "/home";
  } catch { return "/home"; }
}
