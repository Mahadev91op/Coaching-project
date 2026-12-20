"use client";

import React from "react";
import { Cast, Download, ExternalLink, Lock, Printer, ShieldAlert } from "lucide-react";

export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.replace(/^\//, "").split("/")[0] || null;
    }
    if (
      parsed.hostname.includes("youtube.com") ||
      parsed.hostname.includes("youtube-nocookie.com")
    ) {
      const v = parsed.searchParams.get("v");
      if (v) return v;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === "embed" || p === "shorts" || p === "live");
      if (embedIdx !== -1 && parts[embedIdx + 1]) return parts[embedIdx + 1] ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

export function isDirectVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg|m3u8)(\?.*)?$/i.test(url);
}

export function isImageResource(url: string, fileType?: string): boolean {
  if (fileType?.toUpperCase() === "IMAGE") return true;
  if (/\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(url)) return true;
  if (url.includes("images.unsplash.com") || url.startsWith("data:image/")) return true;
  return false;
}

export function getEmbedDocumentUrl(url: string, fileType?: string): string {
  const driveFileMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (driveFileMatch?.[1]) {
    return `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`;
  }
  const driveOpenMatch = url.match(/drive\.google\.com\/open\?id=([^&]+)/i);
  if (driveOpenMatch?.[1]) {
    return `https://drive.google.com/file/d/${driveOpenMatch[1]}/preview`;
  }
  if (fileType?.toUpperCase() === "PPT" || /\.(ppt|pptx|doc|docx|xls|xlsx)(\?.*)?$/i.test(url)) {
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
  }
  return url;
}

export function InAppVideoPlayer({ videoUrl, title }: { videoUrl: string | null; title: string }) {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  if (!videoUrl) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-slate-900 text-sm text-slate-300">
        No video URL attached to this lesson.
      </div>
    );
  }

  const ytId = extractYouTubeId(videoUrl);
  const directMp4 = isDirectVideoFile(videoUrl);

  const handleCastOrPip = async () => {
    const el = videoRef.current;
    try {
      if (el && "requestPictureInPicture" in el) {
        await el.requestPictureInPicture();
        return;
      }
      if (el) {
        const remote = (el as HTMLVideoElement & { remote?: { prompt: () => Promise<void> } })
          .remote;
        if (remote && typeof remote.prompt === "function") {
          await remote.prompt();
          return;
        }
      }
    } catch {
      // fallback below
    }
    window.open(videoUrl, "_blank", "noreferrer");
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-sm">
      <div className="aspect-video w-full bg-black">
        {directMp4 ? (
          <video
            ref={videoRef}
            key={videoUrl}
            src={videoUrl}
            controls
            playsInline
            controlsList="nodownload"
            className="h-full w-full bg-black object-contain"
          />
        ) : ytId ? (
          <iframe
            key={ytId}
            src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <iframe
            key={videoUrl}
            src={videoUrl}
            title={title}
            allowFullScreen
            className="h-full w-full border-0"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-2.5 text-xs text-slate-200">
        <span className="font-semibold">Ad-Free Player · {title}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCastOrPip()}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 font-semibold text-white transition-colors hover:bg-slate-700"
          >
            <Cast className="h-3.5 w-3.5" />
            Cast / PiP
          </button>
          <a
            href={videoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 font-semibold text-slate-200 hover:bg-slate-700"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Link
          </a>
        </div>
      </div>
    </div>
  );
}

export function UniversalMaterialReader({
  title,
  url,
  fileType,
  fileSizeLabel,
  allowDownload,
  blockScreenshots,
}: {
  title: string;
  url: string;
  fileType?: string;
  fileSizeLabel: string;
  allowDownload: boolean;
  blockScreenshots: boolean;
}) {
  const isImage = isImageResource(url, fileType);
  const embedUrl = getEmbedDocumentUrl(url, fileType);

  return (
    <div
      className={`space-y-3 ${blockScreenshots ? "select-none print:hidden" : ""}`}
      onContextMenu={(e) => {
        if (blockScreenshots) e.preventDefault();
      }}
    >
      {blockScreenshots ? (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>Screenshot, Copy & Print protection is active for this document.</span>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900/5">
        {isImage ? (
          <div className="flex max-h-[70vh] min-h-[280px] items-center justify-center bg-slate-950 p-3">
            <img
              src={url}
              alt={title}
              draggable={false}
              className="max-h-[66vh] w-auto max-w-full rounded-lg object-contain"
            />
          </div>
        ) : (
          <iframe
            src={embedUrl}
            title={title}
            className="h-[65vh] w-full border-0 bg-white"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-500">
          {fileType ?? "DOCUMENT"} · {fileSizeLabel}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {allowDownload ? (
            <>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                download
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 font-bold text-white"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-bold text-slate-700"
              >
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 font-bold text-slate-600">
              <Lock className="h-3.5 w-3.5" /> View Only (Download Disabled)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
