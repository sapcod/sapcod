/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: "/raia",
  output: "standalone",
  outputFileTracingIncludes: {
    "/*": [
      "./prisma/**/*",
      "./storage/templates/**/*",
      "./scripts/**/*",
      "./reference/**/*",
      "./.env",
    ],
  },
  serverExternalPackages: ["bcryptjs", "nodemailer", "tesseract.js", "@prisma/client"],
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=(self)",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
