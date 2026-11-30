// https://nuxt.com/docs/api/configuration/nuxt-config
import { fileURLToPath } from 'node:url'

const ossEntry = fileURLToPath(new URL('./node_modules/ali-oss/lib/client.js', import.meta.url)).replaceAll('\\', '/')

export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',
  devtools: { enabled: false },

  modules: ['@nuxtjs/color-mode', 'nuxt-auth-utils'],

  // Fonts ship from npm (@fontsource) and are bundled into the build, so the site never
  // depends on Google Fonts at build time or at runtime (both are unreliable in mainland China).
  // CJK fonts are split into unicode-range slices; browsers only download the slices a page uses.
  css: [
    '@fontsource/archivo-black/400.css',
    '@fontsource/space-grotesk/400.css',
    '@fontsource/space-grotesk/500.css',
    '@fontsource/space-grotesk/700.css',
    '@fontsource/space-mono/400.css',
    '@fontsource/space-mono/700.css',
    '@fontsource/caveat/700.css',
    '@fontsource/zcool-kuaile/400.css',
    '@fontsource/long-cang/400.css',
    '~/assets/css/tokens.css',
    '~/assets/css/base.css',
    '~/assets/css/prose.css',
  ],

  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: '记录项目、学习和生活的个人博客。' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'alternate', type: 'application/rss+xml', title: 'RSS', href: '/rss.xml' },
      ],
    },
  },

  // Light / dark theme. The choice is kept in a cookie so the server renders the right
  // theme on first paint (no white flash on refresh).
  colorMode: {
    preference: 'light',
    fallback: 'light',
    classSuffix: '',
    storage: 'cookie',
    storageKey: 'blog-color-mode',
  },

  runtimeConfig: {
    // Overridden by NUXT_DATABASE_URL etc. at runtime.
    databaseUrl: 'postgres://blog:blog@localhost:5432/blog',
    adminUsername: 'admin',
    adminPassword: '',
    stagePrivate: { passwordHash: '', encryptionKey: '', gatewayToken: '', allowLoopback: false },
    mediaDir: './data/media',
    mediaStorage: 'local',
    oss: { region: '', endpoint: '', bucket: '', accessKeyId: '', accessKeySecret: '', prefix: 'media/blog' },
    session: {
      maxAge: 60 * 60 * 24 * 14,
      // Secure cookies need HTTPS. Set NUXT_SESSION_COOKIE_SECURE=false only if the site is served over plain HTTP.
      cookie: { secure: true, sameSite: 'lax', httpOnly: true },
    },
    public: {
      siteName: '我的博客',
      siteUrl: 'http://localhost:3000',
      applicationBoard: false,
      mediaBaseUrl: '',
      ossMediaBaseUrl: '',
    },
  },

  routeRules: {
    // The admin is a client-side app; it never needs server rendering or indexing.
    '/admin': { ssr: false, headers: { 'x-robots-tag': 'noindex, nofollow' } },
    '/admin/**': { ssr: false, headers: { 'x-robots-tag': 'noindex, nofollow' } },
  },

  experimental: {
    // Theme transitions are managed locally; route redirects must not overlap them.
    viewTransition: false,
  },

  nitro: {
    compressPublicAssets: true,
    // The SDK publishes both .ts sources and CommonJS .js; use its Node entry at runtime.
    rollupConfig: { external: ['ali-oss', ossEntry] },
    externals: { traceInclude: [ossEntry] },
  },

  typescript: {
    strict: true,
  },
})
