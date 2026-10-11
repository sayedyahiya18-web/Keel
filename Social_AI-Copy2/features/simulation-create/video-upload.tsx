"use client";

import type { ContentProfile, VideoAsset } from "@/types";
import { AppUpload } from "./app-upload";

interface VideoUploadProps {
  video: VideoAsset | null;
  profile: ContentProfile | null;
  targetDescription: string;
  onChange: (video: VideoAsset | null) => void;
  onProfile: (profile: ContentProfile | null) => void;
}

export function VideoUpload({
  video,
  profile,
  targetDescription,
  onChange,
  onProfile,
}: VideoUploadProps) {
  return (
    <AppUpload
      appFiles={video ? [video] : []}
      profile={profile}
      featureName={video?.fileName || ""}
      applicationCategory="Web Application"
      focusAreas={["Payment Gateway", "Login & Auth"]}
      pmPrompt="Evaluate the application feature for usability friction, payment issues, or login hurdles."
      targetDescription={targetDescription}
      onAddFile={(file) => onChange(file)}
      onRemoveFile={() => onChange(null)}
      onProfile={onProfile}
    />
  );
}
