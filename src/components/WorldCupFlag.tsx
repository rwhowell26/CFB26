import { flagSvg, type Nation } from "@/lib/world-cup-nations";

type Props = {
  nation: Nation;
  className?: string;
  title?: string;
};

export function WorldCupFlag({ nation, className = "", title }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`wc-flag ${className}`.trim()}
      src={flagSvg(nation.flag)}
      alt=""
      title={title ?? nation.name}
    />
  );
}
