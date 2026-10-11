import type { ScreenshotEvidence } from "@/types";

interface GenerateScreenshotInput {
  category: "payment" | "auth" | "mobile" | "performance" | "general";
  rating: number;
  selector: string;
  issueType: string;
  personaName: string;
  reviewText: string;
}

export function generateScreenshotEvidence({
  category,
  rating,
  selector,
  issueType,
  personaName,
  reviewText,
}: GenerateScreenshotInput): ScreenshotEvidence {
  const isError = rating <= 2 || /declined|fail|error|timeout|bug|crash|reject/i.test(issueType + " " + reviewText);
  const isSuccess = !isError;
  const isMobile = category === "mobile" || /mobile|iphone|screen|tap/i.test(personaName + " " + reviewText);
  const viewport: "mobile" | "desktop" = isMobile ? "mobile" : "desktop";

  let statusCode = isSuccess ? "200 OK" : "500 Internal Error";
  let errorCallout = issueType;
  let caption = isSuccess
    ? `Verified UI State: Captured by ${personaName} during clean task completion (Order DEMO-1042 · COMPLETED)`
    : `Error Reproduction Proof: Captured by ${personaName} upon encountering declined checkout failure`;

  if (isError) {
    if (category === "payment" || /pay|card|checkout/i.test(selector + " " + reviewText)) {
      statusCode = "402 Payment Declined";
      errorCallout = "Payment could not be completed: The simulated payment was declined.";
    } else if (category === "mobile") {
      statusCode = "UI Viewport Clip";
      errorCallout = "Modal tap target is positioned outside active viewport boundaries.";
    } else if (category === "auth") {
      statusCode = "401 Unauthorized";
      errorCallout = "SSO token redirection loop detected without valid session cookie.";
    } else {
      statusCode = "Uncaught Exception";
      errorCallout = issueType || "Unhandled DOM exception halted interaction flow.";
    }
  } else {
    statusCode = "200 OK";
    errorCallout = "Payment successful: Order confirmed (SIM-12763090).";
  }

  return {
    url: isError ? "/evidence/checkout-error-proof.png" : "/evidence/checkout-success-proof.png",
    caption,
    viewport,
    highlight_selector: selector || (isError ? "#simulate-declined-btn" : "#paypal-checkout-btn"),
    error_callout: errorCallout,
    status_code: statusCode,
    timestamp: new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC",
  };
}
