import Image from "next/image";

/** The gopher mascot, shown in greyscale to match the monochrome theme. */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <Image
      src="/gopher.png"
      alt=""
      width={size}
      height={Math.round(size * 1.345)}
      priority
      className="transition-transform duration-200 group-hover:-rotate-12 motion-reduce:transition-none"
      style={{ width: "auto", height: size, filter: "grayscale(1) contrast(1.25) drop-shadow(2px 2px 0 #000)" }}
    />
  );
}
