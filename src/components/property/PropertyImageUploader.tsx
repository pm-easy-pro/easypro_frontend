"use client";

import { useEffect, useRef, useState } from "react";
import { GripVertical, ImagePlus, Loader2, Star, Trash2, Upload } from "lucide-react";
import axios from "axios";

import { uploadPropertyImages } from "@/lib/api";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.heic,.heif";
const MAX_IMAGES = 12;
const IMAGE_EXT = /\.(jpe?g|png|webp|gif|heic|heif)$/i;

interface PropertyImageUploaderProps {
  value?: string[];
  onChange?: (urls: string[]) => void;
  onBusyChange?: (busy: boolean) => void;
}

function isImageFile(file: File) {
  if (file.type.startsWith("image/")) return true;
  return IMAGE_EXT.test(file.name);
}

function isHeic(file: File) {
  return /heic|heif/i.test(file.type) || /\.heic$|\.heif$/i.test(file.name);
}

async function toJpegIfHeic(file: File): Promise<File> {
  if (!isHeic(file)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9),
    );
    if (!blob) throw new Error("blob");
    const name = file.name.replace(/\.(heic|heif)$/i, "") || "photo";
    return new File([blob], `${name}.jpg`, { type: "image/jpeg" });
  } catch {
    throw new Error("iPhone HEIC зургийг JPG болгоод дахин оруулна уу");
  }
}

function uploadErrorMessage(err: unknown) {
  if (err instanceof Error && err.message && !axios.isAxiosError(err)) {
    return err.message;
  }
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === "string" && detail.trim()) return detail;
  }
  return "Зураг оруулахад алдаа гарлаа. Дахин оролдоно уу.";
}

export function PropertyImageUploader({
  value = [],
  onChange,
  onBusyChange,
}: PropertyImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const images = value.filter(Boolean);

  useEffect(() => {
    onBusyChange?.(uploading);
  }, [uploading, onBusyChange]);

  const commit = (next: string[]) => {
    onChange?.(next.slice(0, MAX_IMAGES));
  };

  const uploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter(isImageFile);
    if (!list.length) {
      setError("Зөвхөн зураг файл сонгоно уу (JPG, PNG, WEBP)");
      return;
    }

    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) {
      setError(`Хамгийн ихдээ ${MAX_IMAGES} зураг оруулна`);
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const prepared: File[] = [];
      for (const file of list.slice(0, remaining)) {
        prepared.push(await toJpegIfHeic(file));
      }
      const urls = await uploadPropertyImages(prepared);
      commit([...images, ...urls]);
    } catch (err) {
      setError(uploadErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const removeAt = (index: number) => {
    commit(images.filter((_, i) => i !== index));
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    commit(next);
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) void uploadFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <button
        type="button"
        disabled={uploading || images.length >= MAX_IMAGES}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragOver(true);
          }
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          if (!e.dataTransfer.files?.length) return;
          e.preventDefault();
          setDragOver(false);
          void uploadFiles(e.dataTransfer.files);
        }}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 transition ${
          dragOver
            ? "border-brand bg-brand/5"
            : "border-slate-200 bg-slate-50 hover:border-brand/40 hover:bg-brand/3"
        } disabled:cursor-not-allowed disabled:opacity-60`}
      >
        {uploading ? (
          <Loader2 className="h-7 w-7 animate-spin text-brand" />
        ) : (
          <Upload className="h-7 w-7 text-brand" />
        )}
        <span className="text-sm font-semibold text-slate-800">Зураг нэмэх</span>
        <span className="text-center text-xs text-slate-500">
          Чирж оруулах эсвэл дарж сонгох · JPG, PNG, WEBP · 8MB · {images.length}/{MAX_IMAGES}
        </span>
      </button>

      {images.length ? (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {images.map((url, index) => (
            <div
              key={`${url}-${index}`}
              draggable={!uploading}
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dragIndex != null) move(dragIndex, index);
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              className={`group relative aspect-square cursor-grab overflow-hidden rounded-xl border bg-slate-100 active:cursor-grabbing ${
                dragIndex === index ? "border-brand opacity-70" : "border-slate-200"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
              {index === 0 ? (
                <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-white">
                  Нүүр
                </span>
              ) : null}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/45 p-1.5">
                <span className="inline-flex items-center text-white" title="Чирж дараалал солих">
                  <GripVertical className="h-3.5 w-3.5" />
                </span>
                <div className="flex gap-1">
                  {index > 0 ? (
                    <button
                      type="button"
                      title="Нүүр болгох"
                      onClick={() => move(index, 0)}
                      className="rounded-md bg-white/95 p-1 text-amber-600"
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    title="Устгах"
                    onClick={() => removeAt(index)}
                    className="rounded-md bg-white/95 p-1 text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {images.length < MAX_IMAGES ? (
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-white text-slate-500 transition hover:border-brand/40 hover:text-brand"
            >
              {uploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <ImagePlus className="h-5 w-5" />
              )}
              <span className="text-[11px] font-semibold">Нэмэх</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <p className="text-xs text-slate-400">
        Эхний зураг нүүр зураг болно. Зургийг чирж дарааллыг нь солино.
      </p>
    </div>
  );
}
