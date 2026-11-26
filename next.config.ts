import type { NextConfig } from "next";

// shortcut: CSP sem script-src (Next injeta scripts inline; exigiria nonce no middleware); fecha iframe, base, form e plugins
const CSP = "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // voltar a uma tela vista há < 5 min não consulta o banco; server actions (revalidatePath/redirect) e F5 limpam esse cache
  experimental: { staleTimes: { dynamic: 300 } },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: CSP },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};

export default nextConfig;
