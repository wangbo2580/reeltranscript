import Image from "next/image";

export function SiteBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <Image
        src="/page-shell-atmosphere-mobile.webp"
        alt=""
        fill
        priority
        sizes="(max-width: 639px) 100vw, 1px"
        className="object-cover opacity-80 sm:hidden"
      />
      <Image
        src="/page-shell-atmosphere-desktop.webp"
        alt=""
        fill
        priority
        sizes="(min-width: 640px) 100vw, 1px"
        className="hidden object-cover opacity-85 sm:block"
      />
    </div>
  );
}
