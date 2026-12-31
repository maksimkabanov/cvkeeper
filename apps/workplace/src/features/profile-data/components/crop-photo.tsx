import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Button, Flex, Group, Slider, Stack, Text } from "@mantine/core";
import { Modal } from "../../windows/windows";
import { useProfileT } from "../i18n";
import { maxZoom, moveCrop, startCrop, zoomCrop, zoomOf, type Crop } from "../model/crop";
import { sizeOf } from "../model/image";

/** Side of the frame on the screen, in CSS pixels. */
const FRAME = 260;

/** An arrow key moves the photo by this part of the frame. */
const KEY_STEP = 0.03;

const ARROWS: Partial<Record<string, [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

type CroppedProps = {
  image: HTMLImageElement;
  crop: Crop;
  width: number;
  height: number;
  style?: CSSProperties;
};

/** The kept part as `object-fit: cover` of a template shows it. */
function Cropped({ image, crop, width, height, style }: CroppedProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const density = Math.min(window.devicePixelRatio || 1, 2);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const shown = crop.side * (width / height);
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width * density, height * density);
    context.imageSmoothingQuality = "high";
    context.drawImage(
      image,
      crop.x + (crop.side - shown) / 2,
      crop.y,
      shown,
      crop.side,
      0,
      0,
      width * density,
      height * density,
    );
  }, [image, crop, width, height, density]);
  return (
    <canvas
      ref={canvas}
      aria-hidden
      width={width * density}
      height={height * density}
      style={{ width, height, display: "block", ...style }}
    />
  );
}

type Props = {
  /** The opened file; undefined while the window is closed. */
  image: HTMLImageElement | undefined;
  onCrop: (image: HTMLImageElement, crop: Crop) => void;
  onClose: () => void;
};

/** Asks which part of a photo to keep. */
export function CropPhoto({ image, onCrop, onClose }: Props) {
  const { tr } = useProfileT();
  // Kept while the window closes, or it would be empty on the way
  const [shown, setShown] = useState(image);
  if (image && image !== shown) setShown(image);
  return (
    <Modal
      opened={image !== undefined}
      onClose={onClose}
      title={tr("profileEditor.photo.crop.title")}
      closeButtonProps={{ "aria-label": tr("profiles.cancel") }}
    >
      {shown && <Cropping key={shown.src} image={shown} onCrop={onCrop} onClose={onClose} />}
    </Modal>
  );
}

function Cropping({ image, onCrop, onClose }: Props & { image: HTMLImageElement }) {
  const { tr } = useProfileT();
  const size = sizeOf(image);
  const [crop, setCrop] = useState(() => startCrop(size));
  /** The fingers or the mouse on the photo, by their ids. */
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const largest = maxZoom(size);
  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onPointerDown = (event: PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };
  const onPointerMove = (event: PointerEvent) => {
    const before = pointers.current.get(event.pointerId);
    if (!before) return;
    const spreadBefore = spread();
    const now = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, now);
    // Each of two fingers moves the photo by half of its way
    const count = Math.min(pointers.current.size, 2);
    const ratio = spreadBefore > 0 ? spread() / spreadBefore : 1;
    setCrop((current) => {
      const scale = current.side / FRAME / count;
      const moved = moveCrop(current, (before.x - now.x) * scale, (before.y - now.y) * scale, size);
      return ratio === 1 ? moved : zoomCrop(moved, zoomOf(moved, size) * ratio, size);
    });
  };
  const onPointerEnd = (event: PointerEvent) => pointers.current.delete(event.pointerId);

  const onKeyDown = (event: KeyboardEvent) => {
    const [dx, dy] = ARROWS[event.key] ?? [];
    if (dx === undefined || dy === undefined) return;
    event.preventDefault();
    // The photo goes where the arrow points, as it follows the mouse
    setCrop((current) => moveCrop(current, -dx * current.side * KEY_STEP, -dy * current.side * KEY_STEP, size));
  };

  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        {tr("profileEditor.photo.crop.hint")}
      </Text>
      <Group gap="lg" justify="center" align="center">
        <button
          type="button"
          data-autofocus
          aria-label={tr("profileEditor.photo.crop.move")}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onKeyDown={onKeyDown}
          onWheel={({ deltaY }) =>
            setCrop((current) => zoomCrop(current, zoomOf(current, size) * Math.exp(-deltaY / 500), size))
          }
          style={{ padding: 0, border: 0, background: "none", cursor: "grab", touchAction: "none" }}
        >
          <Cropped image={image} crop={crop} width={FRAME} height={FRAME} style={{ borderRadius: 8 }} />
        </button>
        <Stack gap="xs" align="center">
          <Flex direction={{ base: "row", xs: "column" }} gap="xs" align="center">
            <Cropped image={image} crop={crop} width={84} height={84} style={{ borderRadius: "50%" }} />
            <Cropped image={image} crop={crop} width={78} height={96} style={{ borderRadius: 3 }} />
          </Flex>
          <Text size="xs" c="dimmed">
            {tr("profileEditor.photo.crop.preview")}
          </Text>
        </Stack>
      </Group>
      {largest > 1 && (
        <Stack gap={4}>
          <Text size="sm" fw={500}>
            {tr("profileEditor.photo.crop.zoom")}
          </Text>
          <Slider
            min={1}
            max={largest}
            step={0.05}
            label={null}
            thumbLabel={tr("profileEditor.photo.crop.zoom")}
            value={zoomOf(crop, size)}
            onChange={(zoom) => setCrop((current) => zoomCrop(current, zoom, size))}
          />
        </Stack>
      )}
      <Group justify="flex-end">
        <Button variant="default" onClick={onClose}>
          {tr("profiles.cancel")}
        </Button>
        <Button onClick={() => onCrop(image, crop)}>{tr("profileEditor.photo.crop.apply")}</Button>
      </Group>
    </Stack>
  );
}
