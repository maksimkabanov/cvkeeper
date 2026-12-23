import { config } from "@repo/eslint-config/react-internal";

export default [
  ...config,
  {
    files: ["src/**/*.tsx"],
    rules: {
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
