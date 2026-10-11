import { NextResponse } from "next/server";
import { analyzeContent, type FeatureAnalysisRequest } from "@/services/video-analysis";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: FeatureAnalysisRequest;
  try {
    body = (await request.json()) as FeatureAnalysisRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { featureName, appFiles, pmPrompt, focusAreas, applicationCategory, video, targetDescription, hints } = body;

  try {
    const profile = await analyzeContent({
      featureName,
      appFiles,
      pmPrompt,
      focusAreas,
      applicationCategory,
      video: video
        ? {
            fileName: video.fileName,
            duration: video.duration ?? 0,
            mimeType: video.mimeType ?? "application/octet-stream",
          }
        : null,
      targetDescription: targetDescription ?? "",
      hints,
    });
    return NextResponse.json(profile);
  } catch {
    return NextResponse.json({ error: "Analysis failed" }, { status: 500 });
  }
}
