import type { AppFileAsset, ContentProfile } from "@/types";
import {
  type ContentAnalysisInput,
  type ContentAnalyzer,
  getContentAnalyzer,
  registerContentAnalyzer,
} from "@/lib/simulation/content-analyzer";

export type { ContentAnalyzer, ContentAnalysisInput } from "@/lib/simulation/content-analyzer";

export interface FeatureAnalysisRequest {
  featureName?: string;
  appFiles?: AppFileAsset[];
  pmPrompt?: string;
  focusAreas?: string[];
  applicationCategory?: string;
  video?: { fileName: string; duration?: number; mimeType?: string } | null;
  targetDescription: string;
  hints?: { contentQuality?: number; audienceRelevance?: number };
}

export type VideoAnalysisRequest = FeatureAnalysisRequest;

export async function analyzeContent(
  request: FeatureAnalysisRequest,
): Promise<ContentProfile> {
  const analyzer = getContentAnalyzer(process.env.FEATURE_ANALYSIS_PROVIDER || process.env.VIDEO_ANALYSIS_PROVIDER);
  const input: ContentAnalysisInput = {
    featureName: request.featureName,
    appFiles: request.appFiles,
    pmPrompt: request.pmPrompt,
    focusAreas: request.focusAreas,
    applicationCategory: request.applicationCategory,
    video: request.video,
    targetDescription: request.targetDescription,
    hints: request.hints,
  };
  return analyzer.analyze(input);
}

export function registerAnalysisProvider(analyzer: ContentAnalyzer): void {
  registerContentAnalyzer(analyzer);
}
