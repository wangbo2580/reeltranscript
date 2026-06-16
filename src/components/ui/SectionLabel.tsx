type Props = {
  children: React.ReactNode;
  withDot?: boolean;
};

export function SectionLabel({ children, withDot = false }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-[7px] rounded border border-iris/[0.18] bg-iris/[0.08] px-3 py-[5px] text-[11px] font-bold uppercase tracking-[0.09em] text-irislight ${
        withDot ? "label-dot" : ""
      }`}
    >
      {children}
    </span>
  );
}
