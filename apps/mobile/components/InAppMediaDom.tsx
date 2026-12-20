"use dom";

import React from "react";

function extractYouTubeId(url: string): string | null {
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
      const idx = parts.findIndex((p) => p === "embed" || p === "shorts" || p === "live");
      if (idx !== -1 && parts[idx + 1]) return parts[idx + 1] ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

function isDirectVideo(url: string): boolean {
  return /\.(mp4|webm|ogg|m3u8)(\?.*)?$/i.test(url);
}

function isImage(url: string, fileType?: string): boolean {
  if (fileType?.toUpperCase() === "IMAGE") return true;
  if (/\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(url)) return true;
  if (url.includes("images.unsplash.com") || url.startsWith("data:image/")) return true;
  return false;
}

function toEmbedDocumentUrl(url: string, fileType?: string): string {
  const driveFile = url.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (driveFile?.[1]) {
    return `https://drive.google.com/file/d/${driveFile[1]}/preview`;
  }
  const driveOpen = url.match(/drive\.google\.com\/open\?id=([^&]+)/i);
  if (driveOpen?.[1]) {
    return `https://drive.google.com/file/d/${driveOpen[1]}/preview`;
  }
  if (fileType?.toUpperCase() === "PPT" || /\.(ppt|pptx|doc|docx|xls|xlsx)(\?.*)?$/i.test(url)) {
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
  }
  if (/\.pdf(\?.*)?$/i.test(url) || fileType?.toUpperCase() === "PDF") {
    return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`;
  }
  return url;
}

export default function InAppMediaDom({
  mode,
  url,
  title,
  fileType,
  blockScreenshots,
}: {
  mode: "video" | "document";
  url: string;
  title: string;
  fileType?: string;
  blockScreenshots?: boolean;
}) {
  if (mode === "video") {
    const ytId = extractYouTubeId(url);
    const direct = isDirectVideo(url);
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#000000",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {direct ? (
          <video
            src={url}
            controls
            playsInline
            controlsList="nodownload"
            style={{ width: "100%", height: "100%", objectFit: "contain", backgroundColor: "#000" }}
          />
        ) : ytId ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ width: "100%", height: "100%", border: 0 }}
          />
        ) : (
          <iframe
            src={url}
            title={title}
            allowFullScreen
            style={{ width: "100%", height: "100%", border: 0 }}
          />
        )}
      </div>
    );
  }

  const imageDoc = isImage(url, fileType);
  const embedUrl = toEmbedDocumentUrl(url, fileType);

  return (
    <div
      onContextMenu={(e) => {
        if (blockScreenshots) e.preventDefault();
      }}
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: imageDoc ? "#090D16" : "#FFFFFF",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        userSelect: blockScreenshots ? "none" : "auto",
        WebkitUserSelect: blockScreenshots ? "none" : "auto",
        overflow: "hidden",
      }}
    >
      {imageDoc ? (
        <img
          src={url}
          alt={title}
          draggable={false}
          style={{
            maxWidth: "100%",
            maxHeight: "100%",
            width: "auto",
            height: "auto",
            objectFit: "contain",
          }}
        />
      ) : (
        <iframe
          src={embedUrl}
          title={title}
          style={{ width: "100%", height: "100%", border: 0, backgroundColor: "#FFFFFF" }}
        />
      )}
    </div>
  );
}
