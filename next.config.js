/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable server-side features for SQLite
  serverExternalPackages: ['better-sqlite3'],
};

module.exports = nextConfig;
