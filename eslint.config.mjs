import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettier from 'eslint-config-prettier/flat';
import boundaries from 'eslint-plugin-boundaries';
import { globSync, readFileSync } from 'node:fs';

/** 依存の向きの規則（ADR-0026）と `react/no-multi-comp` の対象から外す試作の置き場。 */
const boundariesIgnore = ['src/app/lab/**', 'src/app/top-draft/**'];

/**
 * 先頭に `'use client'` を書いたファイル。boundaries はファイルの中身で選べない
 * ため、設定を読み込むときに探して、パスの一覧として渡す（ADR-0026 の規則 3）。
 */
const clientFiles = globSync('src/**/*.{js,jsx,ts,tsx}', { exclude: boundariesIgnore }).filter(
  // ディレクティブの前に置けるのはコメントだけなので、先頭のコメントを読み飛ばす
  (path) =>
    /^(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*['"]use client['"]/.test(readFileSync(path, 'utf8')),
);

const featureLayers = ['domain', 'application', 'components', 'server'];
const sharedLayers = ['domain', 'components', 'server', 'types'];
const domains = ['feature-domain', 'shared-domain'];
const servers = ['feature-server', 'shared-server'];
const componentsTypes = ['feature-components', 'shared-components'];
const featureTypes = featureLayers.map((layer) => `feature-${layer}`);
const sharedTypes = [...sharedLayers.map((layer) => `shared-${layer}`), 'shared'];

// Phosphor の入口から読み込むと、開発サーバが全アイコンのモジュールを変換して遅くなる（#331）
const phosphorEntryPaths = ['@phosphor-icons/react', '@phosphor-icons/react/ssr'].map((name) => ({
  name,
  message:
    'アイコンごとのファイルから読み込む。例: @phosphor-icons/react/dist/csr/X（サーバ専用は dist/ssr/X）',
}));

/** `to` に並べた要素の種類を、値の import に限って止める。型の import は通す（ADR-0033）。 */
const disallowValue = (types, extra = {}) => ({
  to: { element: { type: types, ...extra } },
  dependency: { kind: 'value' },
});

/**
 * ESLint flat config。
 *
 * `eslint-config-next` は `@next/next` / `react` / `react-hooks` / `import` /
 * `jsx-a11y` の各プラグインと、TypeScript ファイル向けの `@typescript-eslint`
 * プラグインおよびパーサを自前で登録する。そのため FlatCompat も
 * `@eslint/eslintrc` も要らない。
 *
 * @type {import('eslint').Linter.Config[]}
 */
// テストの行を tests/**/support/ の部品で入れさせる no-restricted-syntax の selector
const TEST_ROW_SELECTORS = [
  {
    selector: 'Literal[value=/^\\s*(INSERT(\\s+OR\\s+\\w+)?|REPLACE)\\s+INTO\\b/i]',
    message: '行は tests/**/support/ の部品で入れる。無ければ部品を足す',
  },
  {
    selector: 'TemplateElement[value.raw=/^\\s*(INSERT(\\s+OR\\s+\\w+)?|REPLACE)\\s+INTO\\b/i]',
    message: '行は tests/**/support/ の部品で入れる。無ければ部品を足す',
  },
  {
    selector:
      "CallExpression:matches([callee.property.name=/^(prepare|exec)$/], [callee.name='queryLocalD1']) > Literal.arguments:first-child[value=/^\\s*(INSERT|REPLACE)\\b/i]",
    message: '行は tests/**/support/ の部品で入れる。無ければ部品を足す',
  },
  {
    selector:
      "CallExpression:matches([callee.property.name=/^(prepare|exec)$/], [callee.name='queryLocalD1']) > .arguments:first-child Literal[value=/^\\s*(INSERT|REPLACE)\\b/i]",
    message: '行は tests/**/support/ の部品で入れる。無ければ部品を足す',
  },
  {
    selector:
      "CallExpression:matches([callee.property.name=/^(prepare|exec)$/], [callee.name='queryLocalD1']) > .arguments:first-child TemplateElement:first-child[value.raw=/^\\s*(INSERT|REPLACE)\\b/i]",
    message: '行は tests/**/support/ の部品で入れる。無ければ部品を足す',
  },
  {
    selector:
      "CallExpression:matches([callee.property.name=/^(prepare|exec)$/], [callee.name='queryLocalD1']) > TemplateLiteral.arguments:first-child > TemplateElement:first-child[value.raw=/^\\s*(INSERT|REPLACE)\\b/i]",
    message: '行は tests/**/support/ の部品で入れる。無ければ部品を足す',
  },
];

const config = [
  {
    ignores: [
      '.next/**',
      'dist/**',
      '.vinext/**',
      '.wrangler/**',
      'out/**',
      'build/**',
      'cloudflare-env.d.ts',
    ],
  },

  // next + next/core-web-vitals
  ...nextCoreWebVitals,

  // jsx-a11y の recommended 全体。eslint-config-next が有効にするのは 34 ルール
  // 中 6 ルールだけなので、残りを明示的に足す。
  // プラグイン本体は eslint-config-next が登録済みで、そこに入っているのは
  // `_interop_require_wildcard` を通した複製オブジェクトである。
  // `jsxA11y.flatConfigs.recommended` をそのまま展開すると同じキーに別の
  // オブジェクトを割り当てることになり `Cannot redefine plugin "jsx-a11y"`
  // で落ちる。だからルールだけを取り出す。
  {
    // `eslint-config-next` がプラグインを登録する対象は JSX を書ける拡張子に
    // 限られる。`postcss.config.cjs` のような `.cjs` を含めると
    // `Cannot find plugin "jsx-a11y"` で落ちるため、範囲を揃える。
    name: 'jsx-a11y/recommended',
    files: ['**/*.{js,mjs,jsx,ts,tsx}'],
    rules: jsxA11y.flatConfigs.recommended.rules,
  },

  // prettier と競合する整形系ルールを落とす。他の config より後に置く。
  prettier,

  {
    name: 'synsk/rules',
    files: ['**/*.{js,mjs,jsx,ts,tsx}'],
    rules: {
      'react/function-component-definition': [2, { namedComponents: 'arrow-function' }],
      'no-console': 2,
      'no-restricted-imports': [2, { paths: phosphorEntryPaths }],
    },
  },

  {
    // ページの中に部品を置かない。部品は components/ か、同じフォルダの別ファイルに置く（#333）
    name: 'synsk/app-pages',
    files: ['src/app/**/page.tsx'],
    ignores: boundariesIgnore,
    rules: {
      'react/no-multi-comp': 2,
    },
  },

  {
    // Server Action のファイル。組み立て（Repository の実装・R2・env を渡すこと）は
    // server/queries.ts の組み立て用の関数が持つ。型は domain/ か application/ に置く（#333）
    name: 'synsk/server-actions',
    files: ['src/features/*/server/actions.ts'],
    rules: {
      // flat config は同じ規則の設定を後のもので置き換えるため、Phosphor の制限も並べ直す
      'no-restricted-imports': [
        2,
        {
          paths: [
            ...phosphorEntryPaths,
            ...[
              '@/shared/server/env',
              '@/shared/server/media-storage',
              '@/shared/server/media-usage',
              '@/shared/server/organization-repository',
              'cloudflare:workers',
            ].map((name) => ({
              name,
              allowTypeImports: true,
              message: '組み立ては server/queries.ts の組み立て用の関数から受け取る（#333）',
            })),
          ],
          patterns: [
            {
              group: ['**/d1-*'],
              allowTypeImports: true,
              message:
                'Repository の実装は server/queries.ts の組み立て用の関数から受け取る（#333）',
            },
          ],
        },
      ],
      // 'use server' のファイルの export は、すべて Server Function になる（React の 'use server'）
      'no-restricted-syntax': [
        2,
        {
          selector: "ExportNamedDeclaration[exportKind='type']",
          message: '型は domain/ か application/ に置き、そこから import する（#333）',
        },
        {
          selector: "ExportSpecifier[exportKind='type']",
          message: '型は domain/ か application/ に置き、そこから import する（#333）',
        },
      ],
    },
  },

  {
    // 依存の向き（docs/decisions/0026-code-structure-adop.md の規則 1〜5）。
    // 既定は許可にし、禁止だけを並べる（ADR-0033）。import 先の解決は
    // eslint-config-next が設定する `import/resolver` を使う。
    name: 'synsk/boundaries',
    files: ['**/*.{js,mjs,jsx,ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'boundaries/ignore': boundariesIgnore,
      'boundaries/legacy-templates': false,
      'boundaries/elements': [
        ...featureLayers.map((layer) => ({
          type: `feature-${layer}`,
          pattern: `src/features/*/${layer}`,
          capture: ['feature'],
          partialMatch: false,
        })),
        ...sharedLayers.map((layer) => ({
          type: `shared-${layer}`,
          pattern: `src/shared/${layer}`,
          partialMatch: false,
        })),
        { type: 'shared', pattern: 'src/shared', partialMatch: false },
        { type: 'app', pattern: 'src/app', partialMatch: false },
        // どの層にも当たらないファイルを受け止める（ADR-0033）
        { type: 'other', pattern: '**' },
      ],
      'boundaries/files': [{ pattern: clientFiles, category: 'client' }],
    },
    rules: {
      'boundaries/dependencies': [
        2,
        {
          default: 'allow',
          policies: [
            {
              from: { element: { type: featureTypes } },
              disallow: disallowValue(featureTypes, {
                captured: { feature: '!{{ from.element.captured.feature }}' },
              }),
              message: '規則 1: 機能どうしは import しない（ADR-0026）',
            },
            {
              from: { element: { type: sharedTypes } },
              disallow: disallowValue(featureTypes),
              message: '規則 2: shared/ は features/ を import しない（ADR-0026）',
            },
            {
              from: { file: { categories: { anyOf: ['client'] } } },
              disallow: disallowValue(servers),
              message: "規則 3: 'use client' のファイルは server/ を import しない（ADR-0026）",
            },
            {
              from: { element: { type: domains } },
              disallow: disallowValue([...servers, ...componentsTypes]),
              message: '規則 4: domain/ は server/ も components/ も import しない（ADR-0026）',
            },
            {
              from: { element: { type: 'feature-application' } },
              disallow: disallowValue([...servers, ...componentsTypes]),
              message:
                '規則 5: application/ は server/ も components/ も直接 import しない。インタフェースを介す（ADR-0026）',
            },
          ],
        },
      ],
    },
  },

  {
    // `@typescript-eslint` プラグインは eslint-config-next が TypeScript
    // ファイルにだけ登録するため、ルールの適用範囲も揃える。
    name: 'synsk/rules-typescript',
    files: ['**/*.{ts,tsx,mts,cts}'],
    rules: {
      '@typescript-eslint/no-unused-vars': 2,
      '@typescript-eslint/no-explicit-any': 2,
    },
  },

  {
    // テストは行を tests/**/support/ の部品で入れる。部品は省いた列に既定の値を持つので、
    // スキーマの列が変わっても直すのは部品だけになる。マイグレーションのテストは、
    // 古い版のスキーマに対して SQL を書くので外す。
    //
    // 止めるのは 2 つ。INSERT … INTO・REPLACE INTO の文を 1 つの文字列に書いたものと、
    // prepare・exec・queryLocalD1 に渡す最初の引数の中で、INSERT か REPLACE で始まる断片
    // （'INSERT ' + 'INTO …' のように分けたもの）。SQL の断片を変数に置いてから渡す書き方は止められない
    name: 'synsk/test-rows-via-support',
    files: ['tests/**/*.{ts,tsx,mts}'],
    ignores: ['tests/**/support/**', 'tests/migrations/**', 'tests/workers/migrations.test.ts'],
    rules: {
      'no-restricted-syntax': [2, ...TEST_ROW_SELECTORS],
    },
  },

  {
    // E2E のテストは、ADR-0059 の判定で決めたレベルの札（@level1・@level2・@level3）を持つ。
    // 札の無いテストは PR の CI で回るので、付け忘れると PR の CI の E2E が増えていく。
    // 同じファイルに当たる no-restricted-syntax の設定は後のもので置き換わるので、
    // テストの行の決まりもここに並べる
    name: 'synsk/e2e-level-tag',
    files: ['tests/e2e/**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        2,
        ...TEST_ROW_SELECTORS,
        {
          selector:
            "CallExpression[callee.name='test']:not(:has(Property[key.name='tag'][value.value=/^@level[123]$/]))",
          message:
            "E2E のテストに、ADR-0059 の判定で決めたレベルの札を付ける（{ tag: '@level1' } など）",
        },
      ],
    },
  },

  {
    // リポジトリ直下のビルド時 Node スクリプトと `scripts/` の運用スクリプト。
    // 検査の結果を stdout に出すのが役目なので `console` を許す。
    name: 'synsk/build-config-files',
    files: ['*.{js,mjs,cjs,ts,mts,cts}', 'scripts/*.{js,mjs,cjs,ts,mts,cts}'],
    rules: {
      'no-console': 0,
    },
  },
];

export default config;
