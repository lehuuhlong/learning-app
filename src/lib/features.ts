/** Feature switches read from public env vars (inlined at build time). */
export const features = {
  googleAuth: process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true",
};
