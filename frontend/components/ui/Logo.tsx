import Image from "next/image";

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <Image
      src="/gopher.png"
      alt=""
      width={size}
      height={Math.round(size * 1.345)}
      priority
      className="transition-transform duration-200 group-hover:-rotate-12 group-hover:scale-110"
      style={{ width: "auto", height: size, filter: "drop-shadow(2px 2px 0 #111)" }}
    />
  );
}
