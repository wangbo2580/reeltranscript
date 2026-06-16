"use client";

// Re-opens the cookie banner. Required in the footer by the Cookie Policy.
export function CookiePrefsButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("open-cookie-prefs"))}
      className="text-[13px] text-muted transition-colors hover:text-body"
    >
      Cookie Preferences
    </button>
  );
}
