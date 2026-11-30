import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  dynamicStartUrl: false,
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: false,
  reloadOnOnline: false,
  publicExcludes: [
    "!noprecache/**/*",
    "!fontawesome/css/!(fontawesome.min|solid.min|sharp-solid.min).css",
    "!fontawesome/webfonts/!(fa-solid-900|fa-sharp-solid-900).woff2",
    "!fonts/*-OFL.txt",
    "!Murdle_Title_Translated.csv",
  ],
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  turbopack: {},
};

export default withPWA(nextConfig);
