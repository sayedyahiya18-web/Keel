"use client";

import { useState } from "react";
import type { AppFileAsset, AppFileType } from "@/types";

export const ACCEPTED_EXTENSIONS = ".png,.jpg,.jpeg,.webp,.svg,.pdf,.md,.txt,.json,.docx,.fig,.csv,.ts,.tsx,.js,.zip,.log,.yaml,.yml,.xml,.html,.py,.java,.sh,.report,.junit";

function detectFileType(fileName: string, mimeType: string): AppFileType {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (["png", "jpg", "jpeg", "webp", "svg", "gif"].includes(ext) || mimeType.startsWith("image/")) {
    return "screenshot";
  }
  if (["pdf", "docx", "doc"].includes(ext) || mimeType.includes("pdf") || mimeType.includes("word")) {
    return "prd_doc";
  }
  if (["csv", "tsv"].includes(ext) || /ticket|complaint|zendesk|support|nps|csat/i.test(fileName)) {
    return "complaint_csv";
  }
  if (["md", "txt", "rtf", "log", "xml", "report", "junit"].includes(ext)) {
    return "spec";
  }
  if (["json", "ts", "tsx", "js", "yaml", "yml", "py", "java", "sh"].includes(ext)) {
    return "code";
  }
  if (["fig", "sketch", "xd"].includes(ext)) {
    return "mockup";
  }
  return "other";
}

export function useAppUpload(
  onAdd: (asset: AppFileAsset) => void,
) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    setError(null);
    setBusy(true);

    const fileType = detectFileType(file.name, file.type);
    const id = `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    try {
      let textSnippet: string | null = null;
      let fileUrl: string | null = null;

      if (fileType === "screenshot") {
        fileUrl = URL.createObjectURL(file);
        textSnippet = `[Screenshot: ${file.name}]`;
      } else {
        // Attempt to read text for any non-image file
        try {
          const text = await file.text();
          if (text && text.trim().length > 0) {
            textSnippet = text.slice(0, 50000);
          }
        } catch {
          textSnippet = `[Document: ${file.name} - ${fileType}]`;
        }
      }

      const asset: AppFileAsset = {
        id,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || "application/octet-stream",
        fileType,
        fileUrl,
        textSnippet,
        uploadStatus: "ready",
        createdAt: new Date().toISOString(),
      };

      onAdd(asset);
    } catch {
      setError(`Failed to read file ${file.name}.`);
    } finally {
      setBusy(false);
    }
  };

  return { handleFile, busy, error };
}
