// Layer rules from CLAUDE.md, section 3. Each app adds `appLayerRules` to its ESLint config.

const RULE = "@typescript-eslint/no-restricted-imports";

const OTHER_APPS = {
  group: ["**/web-customers/**", "**/web-providers/**", "**/web-admin/**"],
  message: "An app can't import from another app.",
};
const MOCKS = {
  regex: "^@car-rentals/mock-backend",
  message: "Only lib/gateways.ts may use the mock backend.",
};
const FEATURE_INTERNALS = {
  regex: "^@/features/[^/]+/.+",
  message: "Import a feature through its index.ts.",
};
const GATEWAYS = { regex: "(^|/)lib/gateways$", message: "Use a service from lib/services instead of a gateway." };

const EVERYWHERE = [OTHER_APPS, MOCKS, FEATURE_INTERNALS];

const NO_HOOK_CALLS = (layer) => ({
  selector: "CallExpression[callee.name=/^use[A-Z]/], CallExpression[callee.property.name=/^use[A-Z]/]",
  message: `${layer} can't use hooks. Move this to a hook in the feature.`,
});

const imports = (patterns) => ({ [RULE]: ["error", { patterns }] });

/** Later entries replace earlier ones for the same file, so each entry lists all its patterns. */
export const appLayerRules = [
  { files: ["**/*.{ts,tsx}"], ignores: ["lib/gateways.ts"], rules: imports([...EVERYWHERE, GATEWAYS]) },
  // Services are built from the gateways here.
  { files: ["lib/services.ts"], rules: imports(EVERYWHERE) },
  {
    files: ["app/**/page.tsx"],
    rules: {
      ...imports([
        ...EVERYWHERE,
        GATEWAYS,
        { regex: "^(@car-rentals/core|@tanstack/react-query|react-hook-form)|(^|/)lib/services$", message: "Pages only render a container." },
      ]),
      "no-restricted-syntax": ["error", NO_HOOK_CALLS("Pages")],
    },
  },
  {
    files: ["features/*/views/**/*.{ts,tsx}"],
    rules: {
      ...imports([
        OTHER_APPS,
        {
          regex: "^(?!(@car-rentals/ui|@car-rentals/web-kit/views|next/link)$|\\./|\\.\\./views/)",
          allowTypeImports: true,
          message: "Views import only @car-rentals/ui, @car-rentals/web-kit/views, next/link, other views and types.",
        },
      ]),
      "no-restricted-globals": ["error", "fetch", "localStorage", "sessionStorage", "window", "document"],
      "no-restricted-syntax": [
        "error",
        NO_HOOK_CALLS("Views"),
        { selector: "NewExpression[callee.name='Date'], MemberExpression[object.name=/^(Date|Intl|Math)$/]", message: "Views show ready values. Calculate and format in a service." },
      ],
    },
  },
  {
    files: ["features/*/hooks/**/*.{ts,tsx}"],
    rules: {
      ...imports([...EVERYWHERE, GATEWAYS, { regex: "/(views|containers)(/|$)", message: "Hooks don't know about views or containers." }]),
      "no-restricted-syntax": ["error", { selector: "JSXElement, JSXFragment", message: "Hooks don't return JSX." }],
    },
  },
];

export const packageLayerRules = [
  {
    files: ["packages/contracts/**/*.ts", "packages/core/**/*.ts"],
    rules: {
      ...imports([
        OTHER_APPS,
        { regex: "^(react|react-dom|next)(/|$)|^@car-rentals/(ui|mock-backend|demo-panel)", message: "This package must also work in React Native: no React, Next.js, UI or mocks." },
      ]),
      "no-restricted-globals": ["error", "window", "document", "localStorage", "sessionStorage", "fetch"],
    },
  },
  {
    files: ["packages/web-kit/src/**/*.{ts,tsx}"],
    rules: imports([OTHER_APPS, { regex: "^@car-rentals/(mock-backend|demo-panel)|^@/", message: "This package is for every web app: no mocks and nothing from one app." }]),
  },
  {
    files: ["packages/contracts/**/*.ts"],
    rules: imports([{ regex: "^(?!zod$|\\./)", message: "Contracts depend only on Zod." }]),
  },
];
