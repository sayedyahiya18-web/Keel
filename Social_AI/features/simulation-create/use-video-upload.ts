"use client";

import { useCallback, useState } from "react";
import type { VideoAsset, VideoMimeType } from "@/types";

const ACCEPTED: Record<string, VideoMimeType> = {
  "video/mp4": "video/mp4",
  "video/quicktime": "video/quicktime",
  "video/webm": "video/webm",
};

export const ACCEPTED_EXTENSIONS = ".mp4,.mov,.webm";
export const MAX_SIZE_BYTES = 300 * 1024 * 1024;

interface ProbeResult {
  duration: number;
  thumbnailUrl: string | null;
}

/** Extract duration + a poster frame entirely in the browser. */
function probeVideo(file: File): Promise<ProbeResult> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.src = url;

    const cleanup = () => URL.revokeObjectURL(url);

    video.onerror = () => {
      cleanup();
      reject(new Error("Could not read video metadata."));
    };

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const seekTo = Math.min(1, duration / 2 || 0);
      video.currentTime = seekTo;
      video.onseeked = () => {
        try {
          const canvas = document.createElement("canvas");
          const scale = 240 / (video.videoWidth || 240);
          canvas.width = 240;
          canvas.height = Math.round((video.videoHeight || 135) * scale);
          const ctx = canvas.getContext("2d");
          let thumbnailUrl: string | null = null;
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            thumbnailUrl = canvas.toDataURL("image/jpeg", 0.6);
          }
          cleanup();
          resolve({ duration, thumbnailUrl });
        } catch {
          cleanup();
          resolve({ duration, thumbnailUrl: null });
        }
      };
    };
  });
}

export function useVideoUpload(onChange: (asset: VideoAsset | null) => void) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = useCallback(
    async (file: File | undefined | null) => {
      setError(null);
      if (!file) return;

      const mime = ACCEPTED[file.type];
      const extOk = /\.(mp4|mov|webm)$/i.test(file.name);
      if (!mime && !extOk) {
        setError("Unsupported format. Use MP4, MOV or WebM.");
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setError("File exceeds the 300 MB limit.");
        return;
      }

      const base: VideoAsset = {
        id: `vid_${Math.random().toString(36).slice(2, 10)}`,
        fileName: file.name,
        fileSize: file.size,
        mimeType: mime ?? "video/mp4",
        fileType: "other",
        fileUrl: null,
        duration: 0,
        thumbnailUrl: null,
        uploadStatus: "uploading",
        createdAt: new Date().toISOString(),
      };
      onChange(base);
      setBusy(true);

      try {
        const probe = await probeVideo(file);
        onChange({
          ...base,
          duration: probe.duration,
          thumbnailUrl: probe.thumbnailUrl,
          uploadStatus: "ready",
        });
      } catch (err) {
        onChange({
          ...base,
          uploadStatus: "error",
          uploadError: err instanceof Error ? err.message : "Upload failed",
        });
        setError("Could not process the video.");
      } finally {
        setBusy(false);
      }
    },
    [onChange],
  );

  return { handleFile, error, busy };
}
