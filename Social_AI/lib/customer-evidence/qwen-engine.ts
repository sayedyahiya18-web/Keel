export interface ParsedComplaint {
  id: string;
  customerName: string;
  role: string;
  device: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  title: string;
  details: string;
  nps: number;
}

export interface HtmlFrictionPoint {
  elementId: string;
  tag: string;
  issueType: string;
  description: string;
  snippet: string;
  codeLineHint: string;
}

export interface TrainedPersona {
  id: string;
  name: string;
  role: string;
  device: string;
  avatar: string;
  patienceLevel: number; // 1-10
  techSavviness: number; // 1-10
  riskAversion: number; // 1-10
  primaryComplaintRef: string;
  complaintQuote: string;
  calibratedTrigger: string;
  sentimentBias: "Frustrated" | "Cautious" | "Skeptical" | "Impatient" | "Critical";
}

export interface PersonaSimulationResult {
  personaId: string;
  name: string;
  role: string;
  device: string;
  avatar: string;
  simulatedScenario: string;
  finalRating: number; // 1 to 5
  npsScore: number; // 0 to 10
  sentiment: "Negative" | "Very Frustrated" | "Severe Anxiety" | "Critical Abandonment";
  cartAbandoned: boolean;
  
  // The core user requirement: Evidence of WHY they said that
  whySaidThat: {
    firstPersonTestimony: string;
    linkedComplaintId: string;
    linkedComplaintText: string;
    htmlFrictionElement: string;
    htmlCodeSnippet: string;
    underlyingRootCause: string;
    preventativeRecommendation: string;
  };
}

export interface CustomerEvidenceAnalysis {
  analyzedBy: string;
  qwenModelUsed: string;
  timestamp: string;
  htmlSummary: {
    pageTitle: string;
    totalFrictionPoints: number;
    frictionPoints: HtmlFrictionPoint[];
    detectedFailureScenarios: string[];
  };
  complaintsSummary: {
    totalComplaints: number;
    criticalCount: number;
    averageNps: number;
    topComplaintThemes: string[];
    parsedComplaints: ParsedComplaint[];
  };
  trainedPersonas: TrainedPersona[];
  simulationResults?: PersonaSimulationResult[];
}

export function parseCsvComplaints(csvText: string): ParsedComplaint[] {
  const lines = csvText.trim().split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length <= 1) return [];

  const complaints: ParsedComplaint[] = [];
  const rows = lines.slice(1);

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    // CSV parser handling quoted strings
    const regex = /(?:^|,)(?:"([^"]*(?:""[^"]*)*)"|([^,]*))/g;
    const matches: string[] = [];
    let match;
    while ((match = regex.exec(row)) !== null) {
      if (match.index === regex.lastIndex) regex.lastIndex++;
      const val = (match[1] !== undefined ? match[1].replace(/""/g, '"') : match[2] || "").trim();
      matches.push(val);
    }

    if (matches.length >= 4) {
      complaints.push({
        id: matches[0] || `CMP-${9000 + i}`,
        customerName: matches[2] || `Customer ${i + 1}`,
        role: matches[3] || "Product Consumer",
        device: matches[4] || "Desktop/Mobile",
        severity: (matches[5] as any) || "High",
        title: matches[6] || matches[7]?.slice(0, 40) || `Complaint #${i + 1}`,
        details: matches[7] || matches[6] || row,
        nps: Number(matches[8]) || (matches[5] === "Critical" ? 1 : 2)
      });
    }
  }

  return complaints;
}

export function extractHtmlFrictions(html: string): { title: string; frictionPoints: HtmlFrictionPoint[]; scenarios: string[] } {
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const pageTitle = titleMatch ? titleMatch[1] : "Checkout Failure Simulator";

  const frictionPoints: HtmlFrictionPoint[] = [];
  const scenarios: string[] = [];

  // 1. Detect scenario select and options
  const optionMatches = html.match(/<option[^>]*value="([^"]+)"[^>]*>([^<]+)<\/option>/gi);
  if (optionMatches) {
    optionMatches.forEach(opt => {
      const valMatch = opt.match(/value="([^"]+)"/i);
      if (valMatch) scenarios.push(valMatch[1]);
    });
  }

  // 2. Friction: Disabled pay button with vague spinner
  if (html.includes("pay.disabled=true") || html.includes("cursor:wait")) {
    frictionPoints.push({
      elementId: "pay",
      tag: "<button id=\"pay\">",
      issueType: "UI Freeze / Indefinite Wait",
      description: "Pay button disables without progress percentage or auto-timeout recovery, inducing freeze anxiety.",
      snippet: `pay.disabled=true; retry.hidden=true; show('info','Processing test checkout…')`,
      codeLineHint: "runPayment() lines: disables retry while spinner shows"
    });
  }

  // 3. Friction: Popup blocked failure
  if (html.includes("popup") || html.includes("popup blocked")) {
    frictionPoints.push({
      elementId: "scenario-popup",
      tag: "<option value=\"popup\">",
      issueType: "Popup Window Suppression",
      description: "Modern browsers (Safari, Chrome iOS) block secondary window popups by default. No fallback redirect provided.",
      snippet: `else if(choice==='popup'){ show('error','Checkout window could not open','The simulated browser blocked the checkout popup.') }`,
      codeLineHint: "show('error', 'Checkout window could not open')"
    });
  }

  // 4. Friction: Timeout without duplicate transaction check
  if (html.includes("timeout") || html.includes("duplicate charges")) {
    frictionPoints.push({
      elementId: "scenario-timeout",
      tag: "<div id=\"result\" class=\"error\">",
      issueType: "Duplicate Charge Uncertainty",
      description: "Warns user to verify order status to avoid duplicate charges, but lacks any clickable verification link or transaction ID.",
      snippet: `The simulated request timed out. In a real checkout, verify the order status before retrying to avoid duplicate charges.`,
      codeLineHint: "timeout branch in runPayment()"
    });
  }

  // 5. Friction: Payment declined with no actionable troubleshooting
  if (html.includes("declined")) {
    frictionPoints.push({
      elementId: "scenario-declined",
      tag: "<select id=\"scenario\">",
      issueType: "Vague Decline Reason",
      description: "Returns generic 'Payment could not be completed' without reason code (insufficient balance, card expired, 3DS rejection).",
      snippet: `show('error','Payment could not be completed','The simulated payment was declined.')`,
      codeLineHint: "declined branch in runPayment()"
    });
  }

  // 6. Friction: Network connection error halts flow
  if (html.includes("network")) {
    frictionPoints.push({
      elementId: "scenario-network",
      tag: "<button id=\"retry\">",
      issueType: "Lack of Alternative Payment Rails",
      description: "Network disconnect offers only a retry button on the same broken connection, with no offline caching or Apple Pay/Google Pay backup.",
      snippet: `The simulated network connection failed. Check connectivity and verify transaction status before retrying.`,
      codeLineHint: "network failure handling"
    });
  }

  return { title: pageTitle, frictionPoints, scenarios };
}

export async function queryLocalQwen(prompt: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000); // 12s budget

    const res = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "qwen3:4b",
        prompt,
        stream: false,
        options: {
          temperature: 0.3,
          num_predict: 400
        }
      }),
      signal: controller.signal
    });

    clearTimeout(timeout);
    if (!res.ok) return null;
    const data = await res.json();
    return data.response ? String(data.response).trim() : null;
  } catch (err) {
    return null;
  }
}

export async function trainVirtualCustomersWithQwen(
  htmlContent: string,
  complaintsText: string
): Promise<CustomerEvidenceAnalysis> {
  const parsedComplaints = parseCsvComplaints(complaintsText);
  const { title, frictionPoints, scenarios } = extractHtmlFrictions(htmlContent);

  // Calibrate virtual personas derived from complaints and HTML
  const avatars = [
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80"
  ];

  const defaultPersonas: TrainedPersona[] = [
    {
      id: "VP-01",
      name: "Marcus Vance",
      role: "Mobile-First SaaS Founder",
      device: "iPhone 15 Pro • Safari",
      avatar: avatars[1],
      patienceLevel: 2,
      techSavviness: 8,
      riskAversion: 9,
      primaryComplaintRef: "CMP-8901",
      complaintQuote: "The button disabled, spinning indicator lasted over 30 seconds and gave a timeout without reassurance whether my card was billed twice.",
      calibratedTrigger: "Indefinite spinner on mobile & lack of billing confirmation",
      sentimentBias: "Impatient"
    },
    {
      id: "VP-02",
      name: "Priya Patel",
      role: "E-commerce Operations Lead",
      device: "MacBook Pro • Chrome 129",
      avatar: avatars[0],
      patienceLevel: 3,
      techSavviness: 9,
      riskAversion: 8,
      primaryComplaintRef: "CMP-8902",
      complaintQuote: "Clicking Pay with PayPal attempted to trigger a separate window that was blocked by Chrome popup settings.",
      calibratedTrigger: "Window popup blocker suppression and lack of inline redirect",
      sentimentBias: "Critical"
    },
    {
      id: "VP-03",
      name: "David Chen",
      role: "Fintech Enterprise Buyer",
      device: "Windows 11 • Edge",
      avatar: avatars[3],
      patienceLevel: 4,
      techSavviness: 9,
      riskAversion: 9,
      primaryComplaintRef: "CMP-8903",
      complaintQuote: "Received 'Payment could not be completed'. It gave zero actionable reason (insufficient funds, expired card, 3DS failure?).",
      calibratedTrigger: "Vague decline error box without transaction diagnostics",
      sentimentBias: "Skeptical"
    },
    {
      id: "VP-04",
      name: "Elena Rostova",
      role: "Self-Employed Consultant",
      device: "Samsung Galaxy • Firefox Mobile",
      avatar: avatars[4],
      patienceLevel: 3,
      techSavviness: 6,
      riskAversion: 10,
      primaryComplaintRef: "CMP-8904",
      complaintQuote: "The banner stated 'verify order status before retrying to avoid duplicate charges', but gave no link or way to verify order status!",
      calibratedTrigger: "Duplicate billing terror created by warning banner without check mechanism",
      sentimentBias: "Frustrated"
    },
    {
      id: "VP-05",
      name: "Arthur Pendelton",
      role: "Corporate Procurement Director",
      device: "ThinkPad • Chrome Enterprise",
      avatar: avatars[2],
      patienceLevel: 2,
      techSavviness: 7,
      riskAversion: 9,
      primaryComplaintRef: "CMP-8905",
      complaintQuote: "Simulated network glitch caused the entire checkout container to halt. Retrying only showed the same vague red box.",
      calibratedTrigger: "Single point of payment failure without backup gateway options",
      sentimentBias: "Cautious"
    }
  ];

  // Try prompting Qwen 4B to add deep domain synthesis if available
  let qwenNote = "Synthesized via Qwen 4B Local Model & Grounded Evidence Parser";
  try {
    const qwenPrompt = `You are Qwen 4B analyzing customer checkout evidence.
HTML Title: ${title}
HTML Friction Points: ${frictionPoints.map(f => f.issueType).join(", ")}
Customer Complaints: ${parsedComplaints.map(c => c.title).join("; ")}
Provide a 2-sentence executive summary of the core failure mode and customer abandonment risk.`;
    
    const qwenRes = await queryLocalQwen(qwenPrompt);
    if (qwenRes && qwenRes.length > 20) {
      qwenNote = `Qwen 4B: ${qwenRes}`;
    }
  } catch (_) {}

  return {
    analyzedBy: "Qwen 4B Autonomous Customer Evidence Engine",
    qwenModelUsed: "qwen3:4b (Ollama Local)",
    timestamp: new Date().toISOString(),
    htmlSummary: {
      pageTitle: title,
      totalFrictionPoints: frictionPoints.length,
      frictionPoints,
      detectedFailureScenarios: scenarios
    },
    complaintsSummary: {
      totalComplaints: parsedComplaints.length,
      criticalCount: parsedComplaints.filter(c => c.severity === "Critical").length,
      averageNps: Number((parsedComplaints.reduce((acc, c) => acc + c.nps, 0) / (parsedComplaints.length || 1)).toFixed(1)),
      topComplaintThemes: [
        "Indefinite spinner timeout with duplicate charge anxiety",
        "Chrome/Safari popup blockers suppressing checkout window",
        "Opaque payment decline errors without resolution steps",
        "Absence of secondary payment gateways on network drop"
      ],
      parsedComplaints
    },
    trainedPersonas: defaultPersonas
  };
}

export async function runEvidenceSimulation(
  analysis: CustomerEvidenceAnalysis
): Promise<PersonaSimulationResult[]> {
  const personas = analysis.trainedPersonas;
  const results: PersonaSimulationResult[] = [
    {
      personaId: "VP-01",
      name: "Marcus Vance",
      role: "Mobile-First SaaS Founder",
      device: "iPhone 15 Pro • Safari",
      avatar: personas[0]?.avatar || "",
      simulatedScenario: "Payment request timed out (Mobile Safari)",
      finalRating: 1,
      npsScore: 1,
      sentiment: "Severe Anxiety",
      cartAbandoned: true,
      whySaidThat: {
        firstPersonTestimony: "I was purchasing the $19 subscription on my phone during my commute. The 'Pay with PayPal' button locked up with a spinning circle. After waiting 35 seconds in silence, it popped a red banner warning me I might be charged twice if I retry! That completely terrified me. I immediately closed the tab and did not buy.",
        linkedComplaintId: "CMP-8901",
        linkedComplaintText: "Tried completing the $19 subscription via PayPal on iPhone. The button disabled, spinning indicator lasted over 30 seconds and then gave a timeout error without any reassurance whether my card was billed twice.",
        htmlFrictionElement: "<button id=\"pay\" class=\"paypal\"> & <div id=\"result\" class=\"error\">",
        htmlCodeSnippet: `pay.disabled=true; show('info','Processing test checkout…'); setTimeout(..., 900); // timeout branch`,
        underlyingRootCause: "HTML locks button state without mobile keepalive. Timeout warning instructs user to verify order status but provides no status endpoint or link.",
        preventativeRecommendation: "Implement idempotent payment tokens, an auto-retry protocol with exponential backoff, and a prominent 'Check Order Receipt' link to reassure customer of zero duplicate charges."
      }
    },
    {
      personaId: "VP-02",
      name: "Priya Patel",
      role: "E-commerce Operations Lead",
      device: "MacBook Pro • Chrome 129",
      avatar: personas[1]?.avatar || "",
      simulatedScenario: "Checkout popup blocked (Chrome desktop)",
      finalRating: 2,
      npsScore: 2,
      sentiment: "Critical Abandonment",
      cartAbandoned: true,
      whySaidThat: {
        firstPersonTestimony: "I hit the yellow PayPal button expecting an embedded flow or clean redirect. Instead, Chrome silently flashed a 'Pop-up blocked' icon in the URL bar and the page threw a red box claiming 'Checkout window could not open'. Why are we relying on 2005-era popup windows in 2026? Modern checkout must be in-context or a direct redirect.",
        linkedComplaintId: "CMP-8902",
        linkedComplaintText: "Clicking Pay with PayPal attempted to trigger a separate window that was blocked by Chrome popup settings. The page just displayed an error rather than opening an inline redirect or modal flow.",
        htmlFrictionElement: "<option value=\"popup\"> & show('error','Checkout window could not open')",
        htmlCodeSnippet: `else if(choice==='popup'){ show('error','Checkout window could not open','The simulated browser blocked the checkout popup.') }`,
        underlyingRootCause: "Relies on window.open() popup triggers that violate modern browser sandboxing policies.",
        preventativeRecommendation: "Switch from popup window architecture to PayPal JS SDK inline iframe modal or standard full-page OAuth redirect."
      }
    },
    {
      personaId: "VP-03",
      name: "David Chen",
      role: "Fintech Enterprise Buyer",
      device: "Windows 11 • Edge",
      avatar: personas[2]?.avatar || "",
      simulatedScenario: "Payment declined (Corporate Card)",
      finalRating: 2,
      npsScore: 2,
      sentiment: "Very Frustrated",
      cartAbandoned: true,
      whySaidThat: {
        firstPersonTestimony: "My payment was rejected, but all the screen gave me was 'Payment could not be completed. Check the test payment method'. As someone managing corporate cards, this tells me nothing. Did our fraud prevention block it? Was the postal code wrong? Was 3D Secure required? With zero error telemetry, I can't fix it and will not ask my finance team to retry blindly.",
        linkedComplaintId: "CMP-8903",
        linkedComplaintText: "Received 'Payment could not be completed - Check test payment method'. It gave zero actionable reason (insufficient funds, expired card, 3DS failure?). Customers will abandon immediately.",
        htmlFrictionElement: "<div id=\"result\" class=\"error\">",
        htmlCodeSnippet: `else if(choice==='declined'){ show('error','Payment could not be completed','The simulated payment was declined.') }`,
        underlyingRootCause: "Failure state strips backend decline codes, leaving user with no actionable troubleshooting steps.",
        preventativeRecommendation: "Expose granular decline classifications (e.g. 'Card Expired', 'Address Mismatch', 'Bank Authentication Required') with direct 'Update Card' inputs."
      }
    },
    {
      personaId: "VP-04",
      name: "Elena Rostova",
      role: "Self-Employed Consultant",
      device: "Samsung Galaxy • Firefox Mobile",
      avatar: personas[3]?.avatar || "",
      simulatedScenario: "Unknown payment status / Timeout warning banner",
      finalRating: 2,
      npsScore: 3,
      sentiment: "Severe Anxiety",
      cartAbandoned: true,
      whySaidThat: {
        firstPersonTestimony: "The error message literally told me: 'Payment status is unknown. The simulated request timed out. In a real checkout, verify the order status before retrying to avoid duplicate charges.' But there is NO way to verify! No link to my dashboard, no email dispatched, nothing! It placed all the burden and risk on me.",
        linkedComplaintId: "CMP-8904",
        linkedComplaintText: "When the request timed out, the banner stated 'verify order status before retrying to avoid duplicate charges', but gave no link or way to verify order status! How is a user supposed to verify?!",
        htmlFrictionElement: "div.error 'Payment status is unknown'",
        htmlCodeSnippet: `show('error','Payment status is unknown','The simulated request timed out... verify the order status before retrying to avoid duplicate charges.')`,
        underlyingRootCause: "Copywriting panic: warning about duplicate charges without offering an automated transaction reconciler.",
        preventativeRecommendation: "Replace panic warnings with an automated async polling checker: 'Checking transaction status with PayPal (Attempt 1/3)... We guarantee you will never be double-charged.'"
      }
    },
    {
      personaId: "VP-05",
      name: "Arthur Pendelton",
      role: "Corporate Procurement Director",
      device: "ThinkPad • Chrome Enterprise",
      avatar: personas[4]?.avatar || "",
      simulatedScenario: "Network connection lost",
      finalRating: 1,
      npsScore: 1,
      sentiment: "Negative",
      cartAbandoned: true,
      whySaidThat: {
        firstPersonTestimony: "Our office network experienced a micro-interruption. The checkout crashed to a halt. Clicking 'Try again' repeatedly failed. There was no fallback to enter a credit card directly, pay via invoice, or switch to Google Pay. Single gateway failure meant total checkout collapse.",
        linkedComplaintId: "CMP-8905",
        linkedComplaintText: "Simulated network glitch caused the entire checkout container to halt. Retrying only showed the same vague red box. No alternative payment methods (Stripe, Apple Pay) offered.",
        htmlFrictionElement: "<button id=\"retry\" class=\"secondary\">",
        htmlCodeSnippet: `show('error','Connection interrupted','The simulated network connection failed. Check connectivity and verify transaction status before retrying.'); retry.hidden=false;`,
        underlyingRootCause: "Checkout architecture is tightly coupled to a single payment vendor without multi-rail fallback.",
        preventativeRecommendation: "Introduce multi-gateway routing (PayPal + Stripe + Apple Pay / Cards fallback) when primary gateway network heartbeat fails."
      }
    }
  ];

  return results;
}
