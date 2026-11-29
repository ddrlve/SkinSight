import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // header ini mengaktifkan SharedArrayBuffer, supaya model bisa jalan di beberapa thread
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
      // file besar disimpan browser, jadi kunjungan berikutnya cepat
      {
        source: "/(model|ort|mediapipe)/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;
