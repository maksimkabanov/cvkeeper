import { config } from "@repo/eslint-config/react-internal";

const WINDOWS = {
  name: "@mantine/core",
  importNames: ["Modal", "ModalRoot", "Drawer", "DrawerRoot"],
  message: "Take windows from features/windows, or one Escape closes all that are open.",
};

/** Folders of `features` for one audience only; what they share stays outside. */
const AUDIENCES = ["company", "recruiting"];

export default [
  ...config,
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/features/windows/windows.tsx", "src/**/*.spec.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        WINDOWS,
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXElement[openingElement.name.property.name='Dropdown'] JSXOpeningElement[name.name='PickFile']",
          message:
            "Put PickFile around the Menu: a closed menu takes its items away, and the file chosen after that is lost.",
        },
      ],
    },
  },
  // After the rule for all: the last one that fits a file replaces the others, so it holds both
  ...AUDIENCES.map((audience) => ({
    files: [`src/features/${audience}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [WINDOWS],
          patterns: AUDIENCES.filter((other) => other !== audience).map((other) => ({
            group: [`**/${other}`, `**/${other}/**`],
            message: "Code of one audience does not use that of another: move what they share out of both.",
          })),
        },
      ],
    },
  })),
];
