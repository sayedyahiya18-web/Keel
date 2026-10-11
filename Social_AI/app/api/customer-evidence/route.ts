import { NextResponse } from "next/server";
import {
  trainVirtualCustomersWithQwen,
  runEvidenceSimulation,
  CustomerEvidenceAnalysis,
} from "@/lib/customer-evidence/qwen-engine";
import {
  SAMPLE_HTML,
  SAMPLE_COMPLAINTS_CSV,
} from "@/lib/customer-evidence/sample-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    sampleHtml: SAMPLE_HTML,
    sampleComplaints: SAMPLE_COMPLAINTS_CSV,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === "analyze") {
      const htmlContent = body.htmlContent || SAMPLE_HTML;
      const complaintsText = body.complaintsContent || SAMPLE_COMPLAINTS_CSV;

      const analysis = await trainVirtualCustomersWithQwen(
        htmlContent,
        complaintsText
      );
      return NextResponse.json({ success: true, analysis });
    }

    if (action === "simulate") {
      const analysis: CustomerEvidenceAnalysis = body.analysis;
      if (!analysis) {
        return NextResponse.json(
          { error: "Missing analysis data for simulation" },
          { status: 400 }
        );
      }

      const results = await runEvidenceSimulation(analysis);
      return NextResponse.json({ success: true, results });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
