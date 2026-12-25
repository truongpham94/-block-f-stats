import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import styles from "@/app/admin/admin.module.css";
import { avatarMaxBytes, avatarTypes, isAvatarType } from "./validation";

export type AvatarCrop = { x: number; y: number; zoom: number };
const initialCrop: AvatarCrop = { x: 0, y: 0, zoom: 1 };
const avatarSize = 512;

function imageSize(image: HTMLImageElement, zoom: number) {
  const scale = zoom / Math.min(image.naturalWidth, image.naturalHeight);
  return { width: image.naturalWidth * scale, height: image.naturalHeight * scale };
}

function constrainCrop(image: HTMLImageElement, crop: AvatarCrop): AvatarCrop {
  const { width, height } = imageSize(image, crop.zoom);
  const limitX = Math.max(0, (width - 1) / 2);
  const limitY = Math.max(0, (height - 1) / 2);
  return {
    x: Math.max(-limitX, Math.min(limitX, crop.x)),
    y: Math.max(-limitY, Math.min(limitY, crop.y)),
    zoom: crop.zoom,
  };
}

async function cropAvatar(image: HTMLImageElement, crop: AvatarCrop, type: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = avatarSize;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");

  const size = Math.min(image.naturalWidth, image.naturalHeight) / crop.zoom;
  const left = (image.naturalWidth - size) / 2 - crop.x * size;
  const top = (image.naturalHeight - size) / 2 - crop.y * size;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, left, top, size, size, 0, 0, avatarSize, avatarSize);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
  if (!blob || !blob.size || blob.size > avatarMaxBytes || !isAvatarType(blob.type)) {
    throw new Error("Could not encode the avatar");
  }

  return new File([blob], `avatar.${avatarTypes[blob.type]}`, { type: blob.type });
}

const arrowOffsets = {
  ArrowLeft: [-0.02, 0],
  ArrowRight: [0.02, 0],
  ArrowUp: [0, -0.02],
  ArrowDown: [0, 0.02],
} as const;

export function AvatarCropDialog({ source, crop: previousCrop, onCancel, onApply }: {
  source: File;
  crop?: AvatarCrop;
  onCancel: () => void;
  onApply: (file: File, crop: AvatarCrop) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; frameWidth: number } | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [crop, setCrop] = useState(previousCrop ?? initialCrop);
  const [encoding, setEncoding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    const url = URL.createObjectURL(source);
    const selectedImage = new window.Image();
    let cancelled = false;
    selectedImage.src = url;
    selectedImage.decode().then(() => {
      if (!cancelled) setImage(selectedImage);
    }).catch(() => {
      if (!cancelled) setError("Không thể mở ảnh này. Vui lòng chọn ảnh khác.");
    });

    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [source]);

  function moveImage(x: number, y: number) {
    if (!image || encoding) return;
    setCrop((current) => constrainCrop(image, { ...current, x: current.x + x, y: current.y + y }));
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!image || encoding || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      frameWidth: event.currentTarget.getBoundingClientRect().width,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const pointer = drag.current;
    if (!pointer || pointer.id !== event.pointerId) return;
    moveImage((event.clientX - pointer.x) / pointer.frameWidth, (event.clientY - pointer.y) / pointer.frameWidth);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }

  function moveWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (!Object.hasOwn(arrowOffsets, event.key)) return;
    event.preventDefault();
    const [x, y] = arrowOffsets[event.key as keyof typeof arrowOffsets];
    moveImage(x, y);
  }

  function changeZoom(zoom: number) {
    if (!image) return;
    setCrop((current) => {
      const ratio = zoom / current.zoom;
      return constrainCrop(image, { zoom, x: current.x * ratio, y: current.y * ratio });
    });
  }

  function cancel() {
    dialog.current?.close();
    onCancel();
  }

  async function apply() {
    if (!image || encoding) return;
    setEncoding(true);
    setError("");
    try {
      const file = await cropAvatar(image, crop, source.type);
      if (!dialog.current?.open) return;
      dialog.current.close();
      onApply(file, crop);
    } catch {
      if (!dialog.current?.open) return;
      setError("Không thể cắt ảnh. Vui lòng thử lại hoặc chọn ảnh khác.");
      setEncoding(false);
    }
  }

  const size = image && imageSize(image, crop.zoom);

  return (
    <dialog
      ref={dialog}
      className={`${styles.dialog} ${styles.cropDialog}`}
      aria-labelledby="avatar-crop-title"
      onCancel={(event) => { event.preventDefault(); cancel(); }}
    >
      <div className={styles.stack}>
        <h2 id="avatar-crop-title">Canh ảnh đại diện</h2>
        {image && size ? (
          <>
            <p id="avatar-crop-hint" className={styles.hint}>Kéo ảnh hoặc dùng phím mũi tên để canh ảnh trong vòng tròn.</p>
            <div
              className={styles.cropFrame}
              role="group"
              aria-label="Vị trí ảnh"
              aria-describedby="avatar-crop-hint"
              tabIndex={0}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onLostPointerCapture={() => { drag.current = null; }}
              onKeyDown={moveWithKeyboard}
            >
              <Image
                src={image.src}
                alt=""
                width={image.naturalWidth}
                height={image.naturalHeight}
                unoptimized
                draggable={false}
                style={{ width: `${size.width * 100}%`, height: `${size.height * 100}%`, left: `${50 + crop.x * 100}%`, top: `${50 + crop.y * 100}%` }}
              />
            </div>
            <label className={styles.field}>
              Thu phóng
              <input
                className={styles.cropZoom}
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={crop.zoom}
                aria-valuetext={`${Math.round(crop.zoom * 100)}%`}
                disabled={encoding}
                onChange={(event) => changeZoom(event.currentTarget.valueAsNumber)}
              />
            </label>
          </>
        ) : !error && <p className={styles.hint} role="status">Đang mở ảnh…</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={`${styles.row} ${styles.cropActions}`}>
          <button className={styles.secondary} type="button" onClick={cancel}>Hủy</button>
          <button className={styles.primary} type="button" disabled={!image || encoding} onClick={apply}>
            {encoding ? "Đang cắt ảnh…" : "Dùng ảnh này"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
