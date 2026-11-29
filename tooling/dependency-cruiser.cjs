/**
 * Layer boundaries. Run: pnpm lint:deps
 *
 *   src/server/algorithms, src/server/domain  pure logic (no React/Next/storage)
 *   src/server/services                       use cases, talk to storage only via repository interfaces
 *   src/server/repositories                   repository interfaces (+ server-side impls later)
 *   src/lib/local-db, src/lib/supabase        storage infrastructure
 *   src/lib/data-client.ts                    composition root: the only UI-facing entry to data
 *   src/app, src/components, src/features, src/hooks   UI
 */
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'server-has-no-ui',
      comment: 'src/server is UI-free so it can run in an API route later.',
      severity: 'error',
      from: { path: '^src/server/' },
      to: {
        path: [
          '(^|/)node_modules/(react|react-dom|next)(/|$)',
          '^src/(app|components|features|hooks|views)/',
        ],
      },
    },
    {
      name: 'pure-logic-is-pure',
      comment: 'algorithms/domain must not touch storage, services or infrastructure.',
      severity: 'error',
      from: { path: '^src/server/(algorithms|domain)/' },
      to: { path: ['^src/server/(services|repositories)/', '^src/lib/', '(^|/)node_modules/(dexie|@supabase)/'] },
    },
    {
      name: 'services-use-repository-interfaces',
      comment: 'Use cases reach storage only through src/server/repositories interfaces.',
      severity: 'error',
      from: { path: '^src/server/services/' },
      to: { path: ['^src/lib/(local-db|supabase)/', '(^|/)node_modules/(dexie|@supabase)/'] },
    },
    {
      name: 'ui-uses-data-client',
      comment: 'UI reaches data only through src/lib/data-client.ts, never storage directly.',
      severity: 'error',
      from: { path: '^src/(app|components|features|hooks|views)/' },
      to: {
        path: [
          '^src/lib/(local-db|supabase)/',
          '^src/server/repositories/',
          '(^|/)node_modules/(dexie|@supabase)/',
        ],
      },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(\\.next|node_modules)/' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
};
