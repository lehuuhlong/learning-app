import { ImageResponse } from "next/og";

import { BrandMark } from "@/lib/brand";

/** Favicon plus the sizes the web app manifest asks for. URLs: /icon/32, /icon/192, /icon/512. */
export function generateImageMetadata() {
  return [32, 192, 512].map((n) => ({ id: String(n), size: { width: n, height: n }, contentType: "image/png" }));
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const size = Number(await id);
  // Small sizes get bolder strokes and less padding so the character survives the downscale.
  const small = size <= 48;
  return new ImageResponse(<BrandMark size={size} inset={small ? 0.1 : 0.16} stroke={small ? 11 : 8} />, {
    width: size,
    height: size,
  });
}
