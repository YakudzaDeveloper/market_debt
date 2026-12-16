/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/customers/[id]/akt": ["./fonts/**"],
  },
  serverExternalPackages: ["exceljs", "pdf-lib", "@pdf-lib/fontkit"],
};
export default nextConfig;
