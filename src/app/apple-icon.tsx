import { ImageResponse } from "next/og";

import { BrandMark } from "@/lib/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS rounds the corners itself, so the square is drawn edge to edge. */
export default function AppleIcon() {
  return new ImageResponse(<BrandMark size={180} radius={0} inset={0.18} />, size);
}
