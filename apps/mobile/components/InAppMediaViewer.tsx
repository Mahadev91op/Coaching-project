import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { VideoView, useVideoPlayer } from "expo-video";
import { WebView } from "react-native-webview";
import { colors, radius } from "../theme/tokens";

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
  return /\.(mp4|webm|ogg|m3u8|mov)(\?.*)?$/i.test(url);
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

function buildEmbedVideoHtml(url: string, title: string): string {
  const ytId = extractYouTubeId(url);
  const safeTitle = title.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const src = ytId
    ? `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`
    : url;

  return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: #000000;
        overflow: hidden;
      }
      iframe {
        width: 100%;
        height: 100%;
        border: 0;
      }
    </style>
  </head>
  <body>
    <iframe
      src="${src}"
      title="${safeTitle}"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowfullscreen
    ></iframe>
  </body>
</html>`;
}

/**
 * Native ExoPlayer (Android) / AVPlayer (iOS) / HTML5 (Web) video player via expo-video.
 */
function NativeDirectVideoPlayer({ url }: { url: string }) {
  const [status, setStatus] = useState<"idle" | "loading" | "readyToPlay" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const player = useVideoPlayer(
    {
      uri: url,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
      },
    },
    (p) => {
      p.loop = false;
    },
  );

  useEffect(() => {
    setStatus(player.status);
    const sub = player.addListener("statusChange", ({ status: nextStatus, error }) => {
      setStatus(nextStatus);
      if (error?.message) {
        setErrorMsg(error.message);
      }
    });
    return () => sub.remove();
  }, [player]);

  return (
    <View style={[styles.fill, styles.darkBg]}>
      <VideoView
        style={styles.fill}
        player={player}
        nativeControls
        allowsPictureInPicture
        contentFit="contain"
      />
      {status === "loading" ? (
        <View
          pointerEvents="none"
          style={[styles.overlayCenter, { backgroundColor: "rgba(0,0,0,0.45)" }]}
        >
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={[styles.loadingText, { color: "#E2E8F0" }]}>Loading video...</Text>
        </View>
      ) : null}
      {status === "error" ? (
        <View style={[styles.overlayCenter, styles.darkBg]}>
          <Ionicons name="alert-circle-outline" size={32} color="#F87171" />
          <Text style={[styles.errorText, { color: "#E2E8F0" }]}>
            {errorMsg || "Video could not be played in-app."}
          </Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Pressable
              onPress={() => {
                setErrorMsg(null);
                setStatus("loading");
                void player.replaceAsync(url);
              }}
              style={styles.retryBtn}
            >
              <Ionicons name="refresh" size={14} color="#FFFFFF" />
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
            <Pressable
              onPress={() => void Linking.openURL(url)}
              style={[styles.retryBtn, { backgroundColor: "#334155" }]}
            >
              <Ionicons name="open-outline" size={14} color="#FFFFFF" />
              <Text style={styles.retryText}>Open External</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export interface InAppMediaViewerProps {
  mode: "video" | "document";
  url: string;
  title: string;
  fileType?: string;
  blockScreenshots?: boolean;
}

/**
 * Cross-platform In-App Media & Document Viewer.
 * - Direct MP4/M3U8/WebM videos use native expo-video (ExoPlayer/AVPlayer).
 * - YouTube/Vimeo embeds & PDF/PPT/Drive documents use react-native-webview on mobile.
 * - Images use native Image with contain scaling.
 */
export default function InAppMediaViewer({
  mode,
  url,
  title,
  fileType,
  blockScreenshots,
}: InAppMediaViewerProps) {
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [hasError, setHasError] = useState(false);

  const directVideo = mode === "video" && isDirectVideo(url);
  const imageDoc = mode === "document" && isImage(url, fileType);
  const embedUrl = useMemo(
    () => (mode === "document" ? toEmbedDocumentUrl(url, fileType) : url),
    [mode, url, fileType],
  );
  const videoHtml = useMemo(
    () => (mode === "video" && !directVideo ? buildEmbedVideoHtml(url, title) : ""),
    [mode, directVideo, url, title],
  );

  // Direct MP4 / HLS video on ALL platforms via expo-video
  if (directVideo) {
    return <NativeDirectVideoPlayer key={url} url={url} />;
  }

  // Web platform rendering for embeds & documents
  if (Platform.OS === "web") {
    if (mode === "video") {
      const ytId = extractYouTubeId(url);
      return (
        <View style={[styles.fill, styles.darkBg]}>
          <iframe
            src={
              ytId
                ? `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`
                : url
            }
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ width: "100%", height: "100%", border: 0 }}
          />
        </View>
      );
    }

    if (imageDoc) {
      return (
        <View style={[styles.fill, styles.darkBg]}>
          <Image source={{ uri: url }} style={styles.fill} resizeMode="contain" />
        </View>
      );
    }

    return (
      <View style={[styles.fill, styles.lightBg]}>
        <iframe
          src={embedUrl}
          title={title}
          style={{ width: "100%", height: "100%", border: 0, backgroundColor: "#FFFFFF" }}
        />
      </View>
    );
  }

  // Native Image Viewer (instant, crisp, zero WebView overhead)
  if (imageDoc) {
    return (
      <View style={[styles.fill, styles.darkBg]}>
        <Image
          source={{ uri: url }}
          style={styles.fill}
          resizeMode="contain"
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setHasError(true);
          }}
        />
        {loading ? (
          <View style={styles.overlayCenter}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : null}
        {hasError ? (
          <View style={styles.overlayCenter}>
            <Ionicons name="image-outline" size={32} color="#94A3B8" />
            <Text style={styles.errorText}>Unable to load image preview</Text>
          </View>
        ) : null}
      </View>
    );
  }

  // Native WebView for YouTube/iframe Videos & Documents (PDF / PPT / Drive)
  return (
    <View style={[styles.fill, mode === "video" ? styles.darkBg : styles.lightBg]}>
      <WebView
        key={`${url}-${reloadKey}`}
        originWhitelist={["*"]}
        source={
          mode === "video"
            ? { html: videoHtml, baseUrl: "https://coaching-project-9gri.onrender.com" }
            : { uri: embedUrl }
        }
        style={styles.fill}
        javaScriptEnabled
        domStorageEnabled
        allowsFullscreenVideo
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        mixedContentMode="always"
        nestedScrollEnabled
        setSupportMultipleWindows={false}
        scalesPageToFit
        onLoadStart={() => {
          setLoading(true);
          setHasError(false);
        }}
        onLoadEnd={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setHasError(true);
        }}
      />

      {loading ? (
        <View style={[styles.overlayCenter, mode === "video" ? styles.darkBg : styles.lightBg]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, mode === "video" && { color: "#CBD5E1" }]}>
            {mode === "video" ? "Loading ad-free video..." : "Opening document..."}
          </Text>
        </View>
      ) : null}

      {hasError ? (
        <View style={[styles.overlayCenter, mode === "video" ? styles.darkBg : styles.lightBg]}>
          <Ionicons name="cloud-offline-outline" size={32} color="#94A3B8" />
          <Text style={[styles.errorText, mode === "video" && { color: "#E2E8F0" }]}>
            Preview could not load. Check internet connection.
          </Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Pressable
              onPress={() => {
                setHasError(false);
                setLoading(true);
                setReloadKey((k) => k + 1);
              }}
              style={styles.retryBtn}
            >
              <Ionicons name="refresh" size={14} color="#FFFFFF" />
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
            <Pressable
              onPress={() => void Linking.openURL(url)}
              style={[styles.retryBtn, { backgroundColor: "#334155" }]}
            >
              <Ionicons name="open-outline" size={14} color="#FFFFFF" />
              <Text style={styles.retryText}>Open External</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {mode === "document" && !loading && !hasError && !blockScreenshots ? (
        <Pressable
          onPress={() => {
            setLoading(true);
            setReloadKey((k) => k + 1);
          }}
          style={styles.floatingReload}
        >
          <Ionicons name="refresh" size={14} color={colors.primary} />
          <Text style={styles.floatingReloadText}>Reload</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, width: "100%", height: "100%" },
  darkBg: { backgroundColor: "#000000" },
  lightBg: { backgroundColor: "#FFFFFF" },
  overlayCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 20,
  },
  loadingText: { fontSize: 12, fontWeight: "600", color: colors.textSecondary },
  errorText: { fontSize: 13, fontWeight: "600", color: colors.textSecondary, textAlign: "center" },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  retryText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  floatingReload: {
    position: "absolute",
    right: 12,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  floatingReloadText: { fontSize: 11, fontWeight: "700", color: colors.primary },
});
