import type {
  CreateWorkPayload,
  LockedWorkResponse,
  UnlockedWorkResponse,
  WorkRecord,
} from "../../shared/types";

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errObj = data as { error?: string; message?: string };
    throw new Error(errObj.error || errObj.message || `请求失败 (${res.status})`);
  }
  return data as T;
}

export async function createWork(payload: CreateWorkPayload): Promise<{
  id: string;
  shareUrl: string;
  work: WorkRecord;
}> {
  const res = await fetch("/api/works", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function fetchWork(
  id: string
): Promise<LockedWorkResponse | UnlockedWorkResponse> {
  const res = await fetch(`/api/works/${encodeURIComponent(id)}`);
  return parseJson(res);
}

export async function unlockWork(
  id: string,
  password: string
): Promise<UnlockedWorkResponse> {
  const res = await fetch(`/api/works/${encodeURIComponent(id)}/unlock`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  return parseJson(res);
}

async function compressImageToWebp(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return file;
  }
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;

  const maxSide = 1440;
  let { width, height } = bitmap;
  if (width > maxSide || height > maxSide) {
    const scale = maxSide / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.84)
  );
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), {
    type: "image/webp",
  });
}

export async function uploadMedia(file: File): Promise<{
  key: string;
  url: string;
  kind: "image" | "audio";
  size: number;
}> {
  const readyFile = file.type.startsWith("image/")
    ? await compressImageToWebp(file)
    : file;

  const form = new FormData();
  form.append("file", readyFile);
  const res = await fetch("/api/upload", {
    method: "POST",
    body: form,
  });
  return parseJson(res);
}
