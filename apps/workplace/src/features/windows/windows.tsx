import { useEffect, useLayoutEffect, useRef } from "react";
import {
  Drawer as MantineDrawer,
  Modal as MantineModal,
  ModalRoot as MantineModalRoot,
  type DrawerProps,
  type ModalProps,
  type ModalRootProps,
} from "@mantine/core";
import { isTaken, WindowStack } from "./window-stack";

const windows = new WindowStack();

/** One for the whole app: with a listener for each window, one Escape closes all of them. Specs have no `window`. */
globalThis.window?.addEventListener(
  "keydown",
  (event) => {
    if (event.key === "Escape" && !isTaken(event)) windows.closeTop();
  },
  { capture: true },
);

function useEscape({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const close = useRef(onClose);
  useLayoutEffect(() => {
    close.current = onClose;
  });
  useEffect(() => (opened ? windows.add(() => close.current()) : undefined), [opened]);
  return { closeOnEscape: false };
}

type WithoutEscape<Props> = Omit<Props, "closeOnEscape">;

/** The windows of Mantine, of which Escape closes only the last opened one. */
export function Modal(props: WithoutEscape<ModalProps>) {
  return <MantineModal {...props} {...useEscape(props)} />;
}

export function ModalRoot(props: WithoutEscape<ModalRootProps>) {
  return <MantineModalRoot {...props} {...useEscape(props)} />;
}

export function Drawer(props: WithoutEscape<DrawerProps>) {
  return <MantineDrawer {...props} {...useEscape(props)} />;
}
