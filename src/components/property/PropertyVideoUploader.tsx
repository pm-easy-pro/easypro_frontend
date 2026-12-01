"use client";

import { useEffect, useRef, useState } from "react";
import { Film, Loader2, Trash2, Upload, Video } from "lucide-react";
import axios from "axios";

import { uploadPropertyVideos } from "@/lib/api";

const ACCEPT = "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov";
const MAX_VIDEOS = 3;
const MAX_BYTES = 80 * 1024 * 1024;
const VIDEO_EXT = /\.(mp4|webm|mov)$/i;

interface PropertyVideoUploaderProps {
  value?: string[];
  onChange?: (urls: string[]) => void;
  onBusyChange?: (busy: boolean) => void;
}

function isVideoFile(file: File) {
  if (file.type.startsWith("video/")) return true;
  return VIDEO_EXT.test(file.name);
}

function uploadErrorMessage(err: unknown) {
  if (err instanceof Error && err.message && !axios.isAxiosError(err)) {
    return err.message;
  }
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === "string" && detail.trim()) return detail;
  }
  return "Бичлэг оруулахад алдаа гарлаа. Дахин оролдоно уу.";
}

export function PropertyVideoUploader({
  value = [],
  onChange,
  onBusyChange,
}: PropertyVideoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const videos = value.filter(Boolean);

  useEffect(() => {
    onBusyChange?.(uploading);
  }, [uploading, onBusyChange]);

  const commit = (next: string[]) => {
    onChange?.(next.slice(0, MAX_VIDEOS));
  };

  const uploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter(isVideoFile);
    if (!list.length) {
      setError("Зөвхөн бичлэг сонгоно уу (MP4, WEBM, MOV)");
      return;
    }

    const remaining = MAX_VIDEOS - videos.length;
    if (remaining <= 0) {
      setError(`Хамгийн ихдээ ${MAX_VIDEOS} бичлэг оруулна`);
      return;
    }

    const oversized = list.find((file) => file.size > MAX_BYTES);
    if (oversized) {
      setError(`Бичлэг хэт том байна (хамгийн ихдээ 80MB): ${oversized.name}`);
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const urls = await uploadPropertyVideos(list.slice(0, remaining));
      commit([...videos, ...urls]);
    } catch (err) {
      setError(uploadErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const removeAt = (index: number) => {
    commit(videos.filter((_, i) => i !== index));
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
        disabled={uploading || videos.length >= MAX_VIDEOS}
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
            ? "border-[#183E95] bg-[#183E95]/5"
            : "border-slate-200 bg-slate-50 hover:border-[#183E95]/40 hover:bg-[#183E95]/5"
        } disabled:cursor-not-allowed disabled:opacity-60`}
      >
        {uploading ? (
          <Loader2 className="h-7 w-7 animate-spin text-[#183E95]" />
        ) : (
          <Upload className="h-7 w-7 text-[#183E95]" />
        )}
        <span className="text-sm font-semibold text-slate-800">Бичлэг нэмэх</span>
        <span className="text-center text-xs text-slate-500">
          MP4, WEBM, MOV · 80MB · {videos.length}/{MAX_VIDEOS}
        </span>
      </button>

      {videos.length ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {videos.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900"
            >
              <video
                src={url}
                className="aspect-video w-full object-cover"
                controls
                playsInline
                preload="metadata"
              />
              <div className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white">
                <Film className="h-3 w-3" />
                Бичлэг {index + 1}
              </div>
              <button
                type="button"
                title="Устгах"
                onClick={() => removeAt(index)}
                className="absolute right-2 top-2 rounded-md bg-white/95 p-1.5 text-red-600 shadow"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {videos.length < MAX_VIDEOS ? (
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="flex aspect-video flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-white text-slate-500 transition hover:border-[#183E95]/40 hover:text-[#183E95]"
            >
              {uploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Video className="h-5 w-5" />
              )}
              <span className="text-[11px] font-semibold">Нэмэх</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <p className="text-xs text-slate-400">
        Богино танилцуулга бичлэг нэмж болно. Нүүр зураг нь зургийн жагсаалтын эхнийх хэвээрээ.
      </p>
    </div>
  );
}
