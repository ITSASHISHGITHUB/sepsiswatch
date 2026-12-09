const isStatic = process.env.NEXT_PUBLIC_STATIC === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  images: { unoptimized: true },
  ...(isStatic
    ? { output: "export", basePath, assetPrefix: basePath, trailingSlash: true }
    : { output: "standalone" }),
};
export default config;
