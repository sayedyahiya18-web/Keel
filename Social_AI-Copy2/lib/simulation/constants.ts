import type {
  AudienceConfig,
  PersonaDimensionKey,
  SimulationConfig,
} from "@/types";

export const AUDIENCE_SIZES = [100, 250, 500, 1000, 5000, 10000] as const;

export const PERSONA_DIMENSIONS: {
  key: PersonaDimensionKey;
  label: string;
  help: string;
}[] = [
  { key: "age", label: "Age", help: "Age distribution skew of the user cohort." },
  { key: "location", label: "Location", help: "Geographic and regional concentration." },
  { key: "profession", label: "Role / Profession", help: "Job titles and user responsibilities." },
  { key: "interests", label: "Workflow focus", help: "App use-cases and feature alignment." },
  {
    key: "technicalSophistication",
    label: "Tech literacy",
    help: "Customer comfort with advanced workflows, APIs, or complex UI.",
  },
  {
    key: "purchasingPower",
    label: "Pricing tolerance",
    help: "Budget authority and willingness to pay or upgrade.",
  },
  {
    key: "socialActivity",
    label: "Feedback propensity",
    help: "How actively this user leaves reviews, files tickets, or advocates.",
  },
  {
    key: "productAffinity",
    label: "Category loyalty",
    help: "Familiarity and baseline affinity for this software category.",
  },
  {
    key: "riskTolerance",
    label: "Friction tolerance",
    help: "Patience with new UI updates, beta bugs, or changing workflows.",
  },
  {
    key: "contentPreferences",
    label: "Platform device mix",
    help: "Desktop, web app, or mobile-first navigation preference.",
  },
];

export const PM_FOCUS_AREA_PRESETS = [
  { id: "payment_gateway", label: "Payment Gateway & Checkout Flow", description: "Credit card handling, 3D-Secure, Stripe/PayPal modal, currencies" },
  { id: "login_auth", label: "Login, SSO & Authentication", description: "OAuth (Google/Apple), 2FA, passwordless, session persistence, team switching" },
  { id: "onboarding_flow", label: "Onboarding & First-Time UX", description: "Welcome wizard, empty states, guided tooltips, activation steps" },
  { id: "pricing_billing", label: "Pricing Tiers & Billing Transparency", description: "Plan upgrades, subscription renewal, VAT/tax clarity, usage limits" },
  { id: "navigation_ui", label: "Navigation & Feature Discoverability", description: "Menu organization, search bar, shortcuts, visual hierarchy" },
  { id: "performance", label: "Performance & Mobile Responsiveness", description: "Load times, responsiveness on small screens, offline handling" },
  { id: "error_handling", label: "Error Handling & Edge Cases", description: "Form validation feedback, network recovery, helpful error messages" },
];

export const APP_CATEGORIES = [
  "B2B SaaS / Productivity",
  "FinTech & Banking App",
  "E-Commerce & Retail",
  "Developer Tools & Cloud Infrastructure",
  "Healthcare & Telehealth",
  "Social & Community Platform",
  "AI & Machine Learning Studio",
  "Mobile Consumer Utility",
];

export const LOCATIONS_CORE = [
  "San Francisco, US",
  "New York, US",
  "Austin, US",
  "London, UK",
  "Berlin, DE",
  "Toronto, CA",
  "Amsterdam, NL",
  "Bangalore, IN",
  "Singapore, SG",
  "Sydney, AU",
];

export const LOCATIONS_WIDE = [
  "Tokyo, JP",
  "Paris, FR",
  "Chicago, US",
  "Seattle, US",
  "Dublin, IE",
  "Tel Aviv, IL",
  "São Paulo, BR",
  "Zurich, CH",
  "Stockholm, SE",
  "Seoul, KR",
];

export const PROFESSIONS_CORE = [
  "Software Engineer",
  "Product Manager",
  "Financial Analyst",
  "Operations Lead",
  "E-commerce Store Owner",
  "Security & IT Admin",
  "UX Designer",
  "Customer Success Manager",
  "Growth Marketer",
  "Engineering Manager",
];

export const PROFESSIONS_WIDE = [
  "Startup Founder",
  "Freelance Designer",
  "Retail Shopper",
  "Accountant",
  "Compliance Officer",
  "Sales Representative",
  "Student / Casual User",
  "Executive VP",
  "DevOps Engineer",
  "Billing Administrator",
];

export const INTERESTS_CORE = [
  "Checkout & Payments",
  "SSO & Security",
  "Quick Navigation",
  "Mobile Responsiveness",
  "Clear Pricing",
  "Fast Performance",
  "Frictionless Onboarding",
  "Error Recovery",
  "Dark Mode & UI Polish",
  "Keyboard Shortcuts",
];

export const INTERESTS_WIDE = [
  "Team Collaboration",
  "Data Export & Invoicing",
  "API Integrations",
  "Automated Workflows",
  "Customer Support",
  "Multi-currency",
  "Biometric Login",
  "Email Notifications",
];

export const FIRST_NAMES = [
  "Ava", "Noah", "Maya", "Leo", "Priya", "Ethan", "Sofia", "Kai", "Amara", "Julian",
  "Nina", "Omar", "Chloe", "Ravi", "Elena", "Marcus", "Yuki", "Hana", "Diego", "Freya",
  "Sam", "Ines", "Tariq", "Lena", "Bruno", "Aisha", "Theo", "Mira", "Jonas", "Zoe",
];

export const LAST_NAMES = [
  "Chen", "Patel", "Okafor", "Nguyen", "Silva", "Kim", "Haddad", "Rossi", "Novak", "Andersson",
  "Fernandez", "Yamamoto", "Cohen", "Mbeki", "Kowalski", "Reyes", "Dubois", "Schmidt", "Ahmed", "Larsen",
];

export function defaultDimensionWeights(): Record<PersonaDimensionKey, number> {
  return {
    age: 0.5,
    location: 0.4,
    profession: 0.75,
    interests: 0.85,
    technicalSophistication: 0.7,
    purchasingPower: 0.65,
    socialActivity: 0.6,
    productAffinity: 0.75,
    riskTolerance: 0.6,
    contentPreferences: 0.5,
  };
}

export const DEFAULT_AUDIENCE: AudienceConfig = {
  targetDescription:
    "Active SaaS customers and end-users testing newly released features, payment flows, and authentication UX.",
  audienceSize: 100,
  dimensionWeights: defaultDimensionWeights(),
};

export const DEFAULT_SIM_CONFIG: SimulationConfig = {
  seedCount: 6,
  rounds: 4,
  networkDensity: 0.12,
  contentQuality: 0.75, // Feature polish
  audienceRelevance: 0.7, // Target fit
  initialEngagementProbability: 0.45,
  shareProbability: 0.25, // Referral / adoption
  commentProbability: 0.35, // Detailed review feedback
  likeProbability: 0.55, // Positive rating
  ignoreProbability: 0.2, // Drop-off / pass
  randomSeed: 42,
  aiMode: false,
  maxAgents: 120,
  maxLlmCalls: 300,
};

export const MATERIALIZE_CAP = 900;
export const AI_AGENT_HARD_CAP = 300;

export const COST_PER_1K_TOKENS: Record<string, number> = {
  openai: 0.0004,
  anthropic: 0.0009,
  local: 0,
  none: 0,
};

export const TOKENS_PER_AGENT_CALL = 650;

export const NODE_STATE_COLORS: Record<string, string> = {
  neutral: "#9ca3af",
  target: "#2563eb",
  exposed: "#60a5fa",
  watched: "#38bdf8",
  engaged: "#7c3aed",
  adopted: "#10b981",
  praised: "#059669",
  critiqued: "#d97706",
  reported_issue: "#dc2626",
  abandoned: "#ef4444",
  churned: "#991b1b",
  passed: "#94a3b8",
  liked: "#10b981",
  commented: "#d97706",
  shared: "#059669",
  saved: "#0d9488",
  followed: "#4f46e5",
  ignored: "#cbd5e1",
  seed: "#111827",
};
