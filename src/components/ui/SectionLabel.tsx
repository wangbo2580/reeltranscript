type Props = {
  children: React.ReactNode;
  withDot?: boolean;
};

export function SectionLabel({ children, withDot = false }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-[7px] whitespace-nowrap rounded border border-iris/[0.18] bg-iris/[0.08] px-2.5 py-[5px] text-[10px] font-bold uppercase tracking-[0.07em] text-irislight sm:px-3 sm:text-[11px] sm:tracking-[0.09em] ${
        withDot ? "label-dot" : ""
      }`}
    >
      {children}
    </span>
  );
}
