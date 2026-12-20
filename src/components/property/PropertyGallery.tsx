"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, ImageIcon, Play } from "lucide-react";
import Lightbox, { type Slide } from "yet-another-react-lightbox";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Video from "yet-another-react-lightbox/plugins/video";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import "yet-another-react-lightbox/plugins/counter.css";

interface PropertyGalleryProps {
  images: string[];
  videos?: string[];
  title: string;
}

type MediaItem = { kind: "image"; src: string } | { kind: "video"; src: string };

function videoMime(src: string) {
  const ext = src.split("?")[0].split(".").pop()?.toLowerCase();
  if (ext === "webm") return "video/webm";
  if (ext === "ogg" || ext === "ogv") return "video/ogg";
  // .mov файлыг ихэнх хөтөч mp4 гэж тоглуулдаг
  return "video/mp4";
}

/**
 * Зураг, бичлэгийг нэг slider-т харуулна. Бичлэг нь нүүр зургийн дараа (2 дахь
 * slide) орж, thumbnail дээр тоглуулах тэмдэгтэй харагдана.
 */
function buildMedia(images: string[], videos: string[]): MediaItem[] {
  const imgs: MediaItem[] = images.filter(Boolean).map((src) => ({ kind: "image", src }));
  const clips: MediaItem[] = videos.filter(Boolean).map((src) => ({ kind: "video", src }));
  if (!imgs.length) return clips;
  return [imgs[0], ...clips, ...imgs.slice(1)];
}

function VideoThumb({ src }: { src: string }) {
  return (
    <>
      <video
        src={`${src}#t=0.5`}
        className="absolute inset-0 h-full w-full object-cover"
        muted
        playsInline
        preload="metadata"
        tabIndex={-1}
        aria-hidden
      />
      <span className="absolute inset-0 flex items-center justify-center bg-black/30">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-[#183E95] shadow">
          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
        </span>
      </span>
    </>
  );
}

export function PropertyGallery({ images, videos = [], title }: PropertyGalleryProps) {
  const media = useMemo(() => buildMedia(images || [], videos || []), [images, videos]);
  const videoCount = media.filter((m) => m.kind === "video").length;
  const imageCount = media.length - videoCount;
  const firstVideoIndex = media.findIndex((m) => m.kind === "video");

  const [active, setActive] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const slides: Slide[] = useMemo(
    () =>
      media.map((m, idx) =>
        m.kind === "video"
          ? {
              type: "video" as const,
              sources: [{ src: m.src, type: videoMime(m.src) }],
              controls: true,
              playsInline: true,
            }
          : { src: m.src, alt: `${title} — зураг ${idx + 1}` },
      ),
    [media, title],
  );

  const openLightbox = useCallback((index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  }, []);

  const go = useCallback(
    (dir: -1 | 1) => {
      if (!media.length) return;
      setActive((i) => (i + dir + media.length) % media.length);
    },
    [media.length],
  );

  useEffect(() => {
    if (lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "VIDEO") return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, lightboxOpen]);

  if (!media.length) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-2xl bg-slate-100 text-slate-400 md:rounded-3xl">
        <div className="text-center">
          <ImageIcon className="mx-auto h-10 w-10 opacity-50" />
          <p className="mt-2 text-sm">Зураг байхгүй</p>
        </div>
      </div>
    );
  }

  const current = media[Math.min(active, media.length - 1)];
  const isVideo = current.kind === "video";

  return (
    <div className="space-y-3">
      <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl bg-slate-900 md:rounded-3xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${current.kind}-${current.src}-${active}`}
            initial={{ opacity: 0.35, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0"
          >
            {isVideo ? (
              <video
                src={current.src}
                className="h-full w-full bg-black object-contain"
                controls
                playsInline
                preload="metadata"
                aria-label={`${title} — бичлэг`}
              />
            ) : (
              <Image
                src={current.src}
                alt={`${title} — зураг ${active + 1}`}
                fill
                className="object-cover"
                unoptimized
                priority={active === 0}
                sizes="(max-width: 1024px) 100vw, 70vw"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {!isVideo && (
          <>
            <button
              type="button"
              onClick={() => openLightbox(active)}
              className="absolute inset-0 z-[5] cursor-zoom-in"
              aria-label="Зургийг бүтэн дэлгэцээр харах"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" />
          </>
        )}

        {media.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
              className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-md backdrop-blur transition hover:bg-white md:opacity-0 md:group-hover:opacity-100"
              aria-label="Өмнөх"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
              className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-md backdrop-blur transition hover:bg-white md:opacity-0 md:group-hover:opacity-100"
              aria-label="Дараах"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => openLightbox(active)}
          className="absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/70 md:opacity-0 md:group-hover:opacity-100"
          aria-label="Бүтэн дэлгэц"
        >
          <Expand className="h-4 w-4" />
        </button>

        {/* Бичлэг байгааг зургийн үед ч мэдэгдэх товч */}
        {videoCount > 0 && !isVideo && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActive(firstVideoIndex);
            }}
            className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 py-1.5 pl-1.5 pr-3 text-xs font-semibold text-slate-900 shadow-md transition hover:bg-white"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#183E95] text-white">
              <Play className="ml-0.5 h-3 w-3 fill-current" />
            </span>
            Бичлэг үзэх
          </button>
        )}

        <div
          className={`absolute right-3 z-10 rounded-lg bg-black/55 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm ${
            isVideo ? "top-3" : "bottom-3"
          }`}
        >
          {active + 1} / {media.length}
          {videoCount > 0 && (
            <span className="ml-1.5 hidden text-white/70 sm:inline">
              · {imageCount} зураг, {videoCount} бичлэг
            </span>
          )}
        </div>
      </div>

      {media.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {media.map((m, idx) => (
            <button
              key={`${m.kind}-${m.src}-${idx}`}
              type="button"
              onClick={() => setActive(idx)}
              onDoubleClick={() => openLightbox(idx)}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-900 transition md:h-20 md:w-28 ${
                active === idx
                  ? "ring-2 ring-[#183E95] ring-offset-2"
                  : "opacity-60 hover:opacity-100"
              }`}
              aria-label={m.kind === "video" ? "Бичлэг" : `Зураг ${idx + 1}`}
              aria-current={active === idx}
            >
              {m.kind === "video" ? (
                <VideoThumb src={m.src} />
              ) : (
                <Image src={m.src} alt="" fill className="object-cover" unoptimized />
              )}
            </button>
          ))}
        </div>
      )}

      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        index={lightboxIndex}
        slides={slides}
        plugins={[Thumbnails, Zoom, Counter, Video]}
        carousel={{ finite: false }}
        controller={{ closeOnBackdropClick: true }}
        on={{
          view: ({ index }) => {
            setLightboxIndex(index);
            setActive(index);
          },
        }}
        thumbnails={{
          position: "bottom",
          border: 0,
          borderRadius: 8,
          padding: 8,
          gap: 8,
          imageFit: "cover",
        }}
        zoom={{
          maxZoomPixelRatio: 3,
          scrollToZoom: true,
        }}
        styles={{
          container: { backgroundColor: "rgba(0, 0, 0, 0.92)" },
        }}
      />
    </div>
  );
}
