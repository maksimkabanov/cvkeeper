import { config } from "@repo/eslint-config/react-internal";

export default [
  ...config,
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/features/windows/windows.tsx", "src/**/*.spec.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          name: "@mantine/core",
          importNames: ["Modal", "ModalRoot", "Drawer", "DrawerRoot"],
          message: "Take windows from features/windows, or one Escape closes all that are open.",
        },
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
];
