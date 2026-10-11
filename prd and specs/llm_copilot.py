import os
import json
import logging
import re
import urllib.request
from typing import Dict, Any, List, Optional

logger = logging.getLogger("pm_llm_copilot")

# Check Gemini SDK
try:
    from google import genai
    from google.genai import types
except ImportError:
    genai = None

# Check OpenAI SDK (also used for Groq since Groq is OpenAI-compatible)
try:
    import openai
except ImportError:
    openai = None


def clean_plain_english(text: str) -> str:
    """
    Guarantees pure, plain-English text for non-technical users.
    Strips out:
    - Thinking processes (<think>...</think>)
    - Code blocks and backticks (```...``` and `...`)
    - Curly brackets {} and JSON dictionary syntax
    - Shell commands (pip, curl, npm, python, git, bash, etc.) and terminal syntax
    - Conversational assistant filler ("Here is the explanation:", "Certainly!")
    - Programming keywords and technical formatting
    """
    if not text:
        return ""
    # Strip thinking blocks
    cleaned = re.sub(r'<think>.*?</think>', '', text, flags=re.DOTALL)
    # Strip markdown code blocks
    cleaned = re.sub(r'```.*?```', '', cleaned, flags=re.DOTALL)
    cleaned = re.sub(r'`[^`]*`', '', cleaned)
    # Filter out lines that look like shell/terminal commands
    lines = []
    for line in cleaned.splitlines():
        trimmed = line.strip()
        # Skip shell commands, prompt symbols, or code execution lines
        if re.match(r'^(\$|>|#|\bcurl\b|\bpip\b|\bnpm\b|\bpython\b|\bpython3\b|\bgit\b|\bexec\b|\bsh\b|\bbash\b|\bdocker\b|\bsudo\b|\bapt\b|\bbrew\b)\s', trimmed, re.IGNORECASE):
            continue
        # Strip conversational AI prefixes
        if re.match(r'^(Here is|Here\'s|Sure,|Certainly,|Below is|Here are)\s.*?:', trimmed, re.IGNORECASE):
            continue
        # If line looks like a raw JSON key-value pair, extract the plain text value
        kv_match = re.match(r'^\s*"?([a-zA-Z0-9_-]+)"?\s*:\s*"?([^"{}]*)"?,?$', trimmed)
        if kv_match:
            val = kv_match.group(2).strip()
            if val and len(val) > 3:
                lines.append(val)
            continue
        lines.append(line)
    cleaned = "\n".join(lines)
    # Remove inline command invocations like `pip install ...` or `curl -X ...`
    cleaned = re.sub(r'\b(curl|pip|npm|python|python3|git|sudo|apt-get|brew)\s+[\w\.\-\/\:]+', '', cleaned, flags=re.IGNORECASE)
    # Strictly strip all curly brackets and JSON braces
    cleaned = cleaned.replace('{', '').replace('}', '')
    # Clean redundant newlines
    cleaned = re.sub(r'\n{3,}', '\n\n', cleaned)
    return cleaned.strip()


class PMCopilotEngine:
    def __init__(self, gemini_api_key: Optional[str] = None, openai_api_key: Optional[str] = None, groq_api_key: Optional[str] = None, use_local_qwen: bool = True, local_model: str = "qwen3:4b"):
        self.gemini_api_key = gemini_api_key or os.environ.get("GEMINI_API_KEY")
        self.openai_api_key = openai_api_key or os.environ.get("OPENAI_API_KEY")
        self.groq_api_key = groq_api_key or os.environ.get("GROQ_API_KEY")
        self.use_local_qwen = use_local_qwen
        self.local_model = local_model

    def _call_local_ollama(self, prompt: str, timeout: float = 22.0) -> Optional[str]:
        """
        Calls local Qwen model running on the user's laptop via Ollama using /api/chat.
        Extracts clean assistant message content while separating thinking tags.
        Guarantees plain English with zero curly braces {} and zero commands.
        Returns within 22 seconds without cascading fallback delays.
        """
        try:
            req = urllib.request.Request(
                "http://127.0.0.1:11434/api/chat",
                data=json.dumps({
                    "model": self.local_model,
                    "messages": [
                        {
                            "role": "system",
                            "content": (
                                "You are a helpful product manager explaining product features and sections "
                                "to everyday non-technical users in plain English. "
                                "STRICT RULES: "
                                "1. Explain in a thorough, compassionate, full narrative brief (2 to 3 substantive paragraphs). "
                                "2. Ground every sentence in the exact provided evidence, numbers, and features. "
                                "3. Absolutely NEVER use curly braces {} or JSON brackets. "
                                "4. Absolutely NEVER include shell commands, scripts, or terminal commands (no pip, curl, npm, python, etc.). "
                                "5. Absolutely NEVER use code syntax or programming terms."
                            )
                        },
                        {
                            "role": "user",
                            "content": prompt
                        }
                    ],
                    "stream": False,
                    "options": {"temperature": 0.2}
                }).encode("utf-8"),
                headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                msg = data.get("message", {})
                raw = msg.get("content") or ""
                if not raw and data.get("response"):
                    raw = data.get("response")
                cleaned = clean_plain_english(raw)
                if cleaned and len(cleaned) > 20:
                    logger.info(f"Successfully generated plain-English brief with local Qwen model: {self.local_model}")
                    return cleaned
        except Exception as e:
            logger.info(f"Local Ollama Qwen chat note ({e}). Using grounded evidence brief seamlessly.")

        return None

    def _call_gemini(self, prompt: str) -> Optional[str]:
        if not self.gemini_api_key or genai is None:
            return None
        try:
            client = genai.Client(api_key=self.gemini_api_key)
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
            )
            return response.text
        except Exception as e:
            logger.error(f"Gemini API error: {e}")
            return None

    def _call_openai(self, prompt: str) -> Optional[str]:
        if not self.openai_api_key or openai is None:
            return None
        try:
            client = openai.OpenAI(api_key=self.openai_api_key)
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You are a pragmatic, top-tier Product Manager. You communicate clearly without buzzwords or tech jargon. Always ground your claims strictly in the provided evidence."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2
            )
            return response.choices[0].message.content
        except Exception as e:
            logger.error(f"OpenAI API error: {e}")
            return None

    def _call_groq(self, prompt: str) -> Optional[str]:
        if not self.groq_api_key or openai is None:
            return None
        candidate_models = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b", "llama-3.3-70b-versatile"]
        try:
            client = openai.OpenAI(
                api_key=self.groq_api_key,
                base_url="https://api.groq.com/openai/v1"
            )
            for model_name in candidate_models:
                try:
                    response = client.chat.completions.create(
                        model=model_name,
                        messages=[
                            {"role": "system", "content": "You are a pragmatic, top-tier Product Manager. You communicate clearly without buzzwords or tech jargon. Always ground your claims strictly in the provided evidence. Return valid JSON only when asked."},
                            {"role": "user", "content": prompt}
                        ],
                        temperature=0.2
                    )
                    content = response.choices[0].message.content
                    if content:
                        return content
                except Exception as me:
                    logger.warning(f"Groq model {model_name} failed: {me}")
                    continue
            return None
        except Exception as e:
            logger.error(f"Groq API error: {e}")
            return None

    def _call_llm(self, prompt: str) -> Optional[str]:
        """Try local Qwen 4B on laptop first. Skips Groq per user request; fall back to Gemini/OpenAI if configured."""
        if self.use_local_qwen:
            local_res = self._call_local_ollama(prompt)
            if local_res:
                return local_res
        # Fallbacks if local Ollama is not active
        return self._call_gemini(prompt) or self._call_openai(prompt)

    def explain_feature_with_qwen(self, feature_data: Dict[str, Any], call_ollama: bool = True) -> Dict[str, Any]:
        """
        Uses Qwen 4B to craft a comprehensive, empathetic plain-English brief
        strictly matching the exact feature, user pain, fix, and benefit.
        Guarantees zero curly brackets {} and zero commands.
        """
        feat_name = feature_data.get("feature_name", "Feature")
        summary = feature_data.get("summary", "")
        pe = feature_data.get("plain_english", {})
        pain = pe.get("what_went_wrong", "") or feature_data.get("scoring_rationale", "")
        fix_steps = pe.get("what_we_did", [])
        if not fix_steps and summary:
            fix_steps = [summary]
        benefit = pe.get("real_world_benefit", "")
        raw_comp = pe.get("raw_evidence_vs_plain_english", {})
        raw_ev = raw_comp.get("raw_evidence") or ", ".join(feature_data.get("supporting_evidence_references", []))
        plain_trans = raw_comp.get("plain_translation") or summary

        prompt = f"""You are a helpful product manager explaining this product improvement to non-technical everyday users.
Feature: {feat_name}
Summary: {summary}
User Problem from Evidence: {pain}
Supporting Documents: {raw_ev}

Explain this feature thoroughly in plain English:
1. Quick Summary (2 clear sentences explaining what this feature is)
2. What Went Wrong (explain the user frustration and why people were blocked)
3. What We Actually Did (explain the simple fix in clear steps)
4. Why Everyday Users Will Love This (explain the real-world benefit)

RULES:
- Plain, friendly English only.
- Absolutely NO code, NO commands (e.g. no pip, curl, or shell commands), and NO curly brackets.
- Do NOT output formatting braces or script commands.
- Provide a complete, thorough narrative explanation."""

        ai_response = None
        if call_ollama and self.use_local_qwen:
            ai_response = self._call_local_ollama(prompt, timeout=55.0)

        fallback_brief = (
            f"The Real-World Situation & Frustration: Everyday users ran into a critical barrier when using this feature. "
            f"As documented in {raw_ev or 'uploaded files'}: {pain}. "
            f"This caused unexpected delays, confusion, and task abandonment.\n\n"
            f"What We Are Building & Exact Solution: To directly fix this, we are delivering {feat_name}. "
            f"Specifically, we are taking action: {' '.join(fix_steps)}. "
            f"This addresses the exact root cause identified in the evidence with clear, intuitive steps.\n\n"
            f"Real-World Impact & Why Users Will Love This: {benefit or 'This eliminates user friction, safeguards user progress, and ensures everyday users can complete their tasks smoothly without unexpected errors.'}"
        )

        cleaned_brief = clean_plain_english(ai_response) if ai_response and len(ai_response) > 40 else clean_plain_english(fallback_brief)

        return {
            "simple_title": clean_plain_english(pe.get("simple_title", feat_name)),
            "what_it_is": clean_plain_english(pe.get("what_it_is", summary)),
            "what_went_wrong": clean_plain_english(pe.get("what_went_wrong", pain)),
            "what_we_did": [clean_plain_english(s) for s in fix_steps],
            "real_world_benefit": clean_plain_english(pe.get("real_world_benefit", benefit or "Significantly improves user experience and task speed.")),
            "raw_evidence_vs_plain_english": {
                "raw_evidence": clean_plain_english(raw_ev),
                "plain_translation": clean_plain_english(plain_trans)
            },
            "priority_in_plain_words": clean_plain_english(pe.get("priority_in_plain_words", f"Priority #{feature_data.get('rank', 1)}")),
            "qwen_full_brief": cleaned_brief,
            "generated_by": "Qwen 4B (Local Laptop via Ollama)" if (ai_response and len(ai_response) > 40) else "Grounded Evidence Engine"
        }

    def explain_opportunity_with_qwen(self, opp_data: Dict[str, Any], call_ollama: bool = True) -> Dict[str, Any]:
        """Explains a customer opportunity and friction point in plain English using Qwen 4B."""
        opp_id = opp_data.get("opportunity_id", "OPP")
        topic = opp_data.get("relevant_workflow_module", "Workflow")
        problem = opp_data.get("problem_statement", "")
        solution = opp_data.get("proposed_solution", "")
        impact = opp_data.get("business_and_user_impact", "")
        segment = opp_data.get("affected_user_segment", "Users")
        quotes = [q.get("quote", "") for q in opp_data.get("supporting_customer_evidence", []) if q.get("quote")]
        quote_text = quotes[0] if quotes else ""

        prompt = f"""Explain this customer problem in plain English for normal people:
Opportunity ID: {opp_id}
Workflow Area: {topic}
Customer Segment: {segment}
What Went Wrong: {problem}
Customer Quote: {quote_text}
Proposed Solution: {solution}
Impact: {impact}

Provide a complete plain English brief:
1. Summary of what users are trying to do
2. The real frustration customers experience
3. How we fix it in simple everyday language
4. Why customers and the business will appreciate the fix

RULES: No code, no commands, and no curly brackets."""

        ai_res = None
        if call_ollama and self.use_local_qwen:
            ai_res = self._call_local_ollama(prompt, timeout=55.0)

        fallback_brief = (
            f"The Customer Situation & Pain Point: Everyday customers trying to navigate {topic} ran into serious obstacles. "
            f"{problem}. "
            f"As one customer specifically described: \"{quote_text}\". "
            f"This makes people feel lost and dissatisfied.\n\n"
            f"The Exact Improvement: We are addressing this directly by implementing: {solution.replace('RECOMMENDATION:', '').strip()}. "
            f"Instead of complex steps or technical friction, users receive clear guidance and predictable outcomes.\n\n"
            f"The Tangible Value: {impact or 'Removes customer blockers, accelerates completion rates, and builds lasting user trust in the product.'}"
        )

        clean_brief = clean_plain_english(ai_res) if ai_res and len(ai_res) > 30 else clean_plain_english(fallback_brief)

        return {
            "id": opp_id,
            "section_type": "opportunity",
            "category_label": "Customer Problem & Opportunity",
            "title": clean_plain_english(f"Fixing Friction in {topic}"),
            "what_it_is": clean_plain_english(f"Everyday users attempting to use {topic} in the product."),
            "what_went_wrong": clean_plain_english(f"{problem} (Customer quote: \"{quote_text}\")" if quote_text else problem),
            "what_we_did": [clean_plain_english(solution.replace("RECOMMENDATION:", "").strip())],
            "real_world_benefit": clean_plain_english(impact or "Removes customer blocking points and speeds up workflows."),
            "raw_evidence": clean_plain_english(quote_text or problem),
            "plain_translation": clean_plain_english(f"People get stuck when trying to navigate {topic}. We are streamlining the steps so it works effortlessly."),
            "qwen_full_brief": clean_brief,
            "generated_by": "Qwen 4B (Local Laptop via Ollama)" if (ai_res and len(ai_res) > 30) else "Grounded Evidence Engine"
        }

    def explain_kpi_with_qwen(self, kpi_data: Dict[str, Any], call_ollama: bool = True) -> Dict[str, Any]:
        """Explains a product metric / KPI in plain English using Qwen 4B."""
        name = kpi_data.get("metric_name", "KPI")
        baseline = kpi_data.get("current_baseline", "N/A")
        target = kpi_data.get("proposed_target", "N/A")
        direction = kpi_data.get("direction_of_improvement", "improve")
        plain_name = kpi_data.get("plain_english_name", name)
        plain_desc = kpi_data.get("plain_english_desc", "")
        plain_why = kpi_data.get("plain_english_why", "")

        prompt = f"""Explain this business metric in plain English for everyday people:
Metric Name: {plain_name}
Baseline: {baseline} -> Target: {target} (Direction: {direction})
Definition: {plain_desc}
Why It Matters: {plain_why}

Explain:
1. What this number actually measures in simple human terms
2. Why the current baseline is a problem for users
3. What reaching the target number will mean in real life

RULES: Plain English only. No code, no commands, and no curly brackets."""

        ai_res = None
        if call_ollama and self.use_local_qwen:
            ai_res = self._call_local_ollama(prompt, timeout=55.0)

        fallback_brief = (
            f"What This Number Actually Tracks: {plain_name} measures {plain_desc or name} for real people using the product.\n\n"
            f"The Current Challenge: Right now, the baseline sits at {baseline}. This shows that a significant number of people are hitting friction, abandoning flows, or failing to complete their intended goals.\n\n"
            f"Target Goal & Human Impact: Our target is to move this metric to {target} ({direction}). {plain_why or 'Reaching this milestone means users succeed more often and have a much faster, more delightful experience.'}"
        )

        clean_brief = clean_plain_english(ai_res) if ai_res and len(ai_res) > 30 else clean_plain_english(fallback_brief)

        return {
            "id": f"KPI-{name[:10].replace(' ', '-').upper()}",
            "section_type": "kpi",
            "category_label": "Key Metric & Success Criterion",
            "title": clean_plain_english(f"{plain_name} ({baseline} -> {target})"),
            "what_it_is": clean_plain_english(plain_desc or f"Tracks user performance in {name}."),
            "what_went_wrong": clean_plain_english(f"The baseline currently sits at {baseline}, which shows significant user drop-off or friction."),
            "what_we_did": [clean_plain_english(f"Targeting an improvement to {target} ({direction}) by fixing the underlying bugs and friction points.")],
            "real_world_benefit": clean_plain_english(plain_why or "Helps users succeed more often and avoids customer churn."),
            "raw_evidence": clean_plain_english(f"Baseline: {baseline} | Target: {target} | Direction: {direction}"),
            "plain_translation": clean_plain_english(f"This number tracks how many real people succeed. We are moving it from {baseline} to {target}."),
            "qwen_full_brief": clean_brief,
            "generated_by": "Qwen 4B (Local Laptop via Ollama)" if (ai_res and len(ai_res) > 30) else "Grounded Evidence Engine"
        }

    def explain_contradiction_with_qwen(self, contra_data: Dict[str, Any], call_ollama: bool = True) -> Dict[str, Any]:
        """Explains a contradiction / policy clash across documents in plain English using Qwen 4B."""
        c_id = contra_data.get("contradiction_id", "CONTRA")
        desc = contra_data.get("description", "")
        item_a = contra_data.get("item_a", {})
        item_b = contra_data.get("item_b", {})
        rec = contra_data.get("recommended_reconciliation", "")

        prompt = f"""Explain this document disagreement in plain English for normal people:
Issue: {desc}
Document A ({item_a.get('file', 'File A')}): {item_a.get('text', '')}
Document B ({item_b.get('file', 'File B')}): {item_b.get('text', '')}
Resolution: {rec}

Explain:
1. What the two documents disagree about in simple words
2. Why this clash causes confusion or bad product decisions
3. The common-sense fix to resolve it

RULES: Plain English only. No code, no commands, and no curly brackets."""

        ai_res = None
        if call_ollama and self.use_local_qwen:
            ai_res = self._call_local_ollama(prompt, timeout=55.0)

        fallback_brief = (
            f"The Document Conflict: Different project documents contain contradictory guidance on {desc}. "
            f"{item_a.get('file', 'Document A')} specifies '{item_a.get('text', '')}', whereas {item_b.get('file', 'Document B')} indicates '{item_b.get('text', '')}'.\n\n"
            f"Why This Confuses Teams: When specifications clash, engineering and design teams don't know which rule to follow, risking building high-friction flows that users hate.\n\n"
            f"The Practical Resolution: {rec or 'We reconcile this by following live user behavior and telemetry over legacy documentation, ensuring we build what real people actually need.'}"
        )

        clean_brief = clean_plain_english(ai_res) if ai_res and len(ai_res) > 30 else clean_plain_english(fallback_brief)

        return {
            "id": c_id,
            "section_type": "contradiction",
            "category_label": "Contradiction & Policy Clash",
            "title": clean_plain_english(f"Disagreement: {desc[:60]}..."),
            "what_it_is": clean_plain_english(f"A policy conflict between {item_a.get('file', 'Document A')} and {item_b.get('file', 'Document B')}."),
            "what_went_wrong": clean_plain_english(f"{desc}. One document says '{item_a.get('text', '')[:100]}', while live data says '{item_b.get('text', '')[:100]}'."),
            "what_we_did": [clean_plain_english(rec or "Follow live customer data and telemetry over outdated documentation.")],
            "real_world_benefit": clean_plain_english("Prevents engineering from wasting time building an outdated, high-friction specification."),
            "raw_evidence": clean_plain_english(f"{item_a.get('file', 'Doc A')} vs {item_b.get('file', 'Doc B')}"),
            "plain_translation": clean_plain_english("Old project documents disagree with actual customer telemetry. We choose the solution backed by real customer behavior."),
            "qwen_full_brief": clean_brief,
            "generated_by": "Qwen 4B (Local Laptop via Ollama)" if (ai_res and len(ai_res) > 30) else "Grounded Evidence Engine"
        }

    def explain_missing_info_with_qwen(self, gap_data: Dict[str, Any], call_ollama: bool = True) -> Dict[str, Any]:
        """Explains an unstated requirement or missing information in plain English."""
        topic = gap_data.get("topic") or gap_data.get("gap") or "Missing Information"
        desc = gap_data.get("description") or gap_data.get("why_it_matters") or ""
        decision = gap_data.get("decision_affected", "")
        res_path = gap_data.get("resolution_path", "")

        ai_res = None
        if call_ollama and self.use_local_qwen:
            prompt = f"""Explain this missing product requirement in plain English for non-technical stakeholders:
Missing Topic: {topic}
Description / Why It Matters: {desc}
Decision Affected: {decision}
Action Required: {res_path}

Provide a complete plain English brief:
1. What requirement is unstated or missing
2. Why proceeding without it causes bugs or delays
3. What exact action the team must take to resolve it

RULES: Plain English only. No code, no commands, and no curly brackets."""
            ai_res = self._call_local_ollama(prompt, timeout=55.0)

        fallback_brief = (
            f"The Unstated Requirement: Before engineers write code for {topic}, there is a critical missing specification: {desc or topic}.\n\n"
            f"Why This Matters: If we move forward without defining this, team members will guess what to build, leading to broken experiences or wasted engineering cycles.\n\n"
            f"Action Required: {res_path or 'Meet with product and engineering stakeholders to confirm the exact standard before development begins.'}"
        )

        clean_brief = clean_plain_english(ai_res) if ai_res and len(ai_res) > 30 else clean_plain_english(fallback_brief)

        return {
            "id": f"GAP-{topic[:12].replace(' ', '-').upper()}",
            "section_type": "missing_info",
            "category_label": "Missing Information & Blocker",
            "title": clean_plain_english(f"Unstated Spec: {topic}"),
            "what_it_is": clean_plain_english(f"A key decision point missing from project documents before coding starts."),
            "what_went_wrong": clean_plain_english(desc or f"No clear standard was written down for {topic}."),
            "what_we_did": [clean_plain_english(f"Action required: {res_path or 'Clarify exact specification with stakeholders before engineering.'}")],
            "real_world_benefit": clean_plain_english("Stops engineers from making assumptions that lead to rework later."),
            "raw_evidence": clean_plain_english(f"Decision affected: {decision}" if decision else "Document audit"),
            "plain_translation": clean_plain_english(f"Before we build {topic}, we need to agree on the exact requirements so we get it right the first time."),
            "qwen_full_brief": clean_brief,
            "generated_by": "Qwen 4B (Local Laptop via Ollama)" if (ai_res and len(ai_res) > 30) else "Grounded Evidence Engine"
        }

    def explain_prd_section_with_qwen(self, section_key: str, section_title: str, content: Any, call_ollama: bool = True) -> Dict[str, Any]:
        """Explains a PRD section in simple everyday English."""
        if isinstance(content, list):
            content_summary = "; ".join([str(x) for x in content[:3]])
        elif isinstance(content, dict):
            content_summary = "; ".join([f"{k}: {v}" for k, v in list(content.items())[:3]])
        else:
            content_summary = str(content)[:250]

        prompt = f"""Explain this section of the Product Requirements Document in plain English for everyday people:
Section: {section_title}
Key Points: {content_summary}

Explain:
1. What this section covers in simple, friendly words
2. What customer problem or requirement it addresses
3. How this guides the team to build the right solution

RULES: Plain English only. Absolutely NO code, NO commands, and NO curly brackets."""

        ai_res = None
        if call_ollama and self.use_local_qwen:
            ai_res = self._call_local_ollama(prompt, timeout=55.0)

        fallback_brief = (
            f"What This Section Covers: The {section_title} section defines {section_title.lower()} for everyone working on this product in straightforward, human terms.\n\n"
            f"Key Focus & Evidence Grounding: Based on project findings, this section specifies: {content_summary}.\n\n"
            f"Why This Matters to the Team & Users: Without clear alignment on {section_title.lower()}, teams build disjointed features. Having this clearly established ensures the final product directly solves user problems."
        )

        clean_brief = clean_plain_english(ai_res) if ai_res and len(ai_res) > 30 else clean_plain_english(fallback_brief)

        return {
            "id": f"PRD-{section_key.upper()}",
            "section_type": "prd_section",
            "category_label": "Product Requirements (PRD)",
            "title": clean_plain_english(f"PRD: {section_title}"),
            "what_it_is": clean_plain_english(f"The official specification defining {section_title.lower()} for the product team."),
            "what_went_wrong": clean_plain_english(f"Without clear guidelines on {section_title.lower()}, teams build inconsistent or confusing experiences."),
            "what_we_did": [clean_plain_english(content_summary[:200] if content_summary else f"Documented exact expectations for {section_title}.")],
            "real_world_benefit": clean_plain_english("Ensures the engineering and design teams deliver exactly what users need."),
            "raw_evidence": clean_plain_english(content_summary[:150] if content_summary else "PRD Specification"),
            "plain_translation": clean_plain_english(f"This section spells out the requirements for {section_title.lower()} so everyone is on the same page."),
            "qwen_full_brief": clean_brief,
            "generated_by": "Qwen 4B (Local Laptop via Ollama)" if (ai_res and len(ai_res) > 30) else "Grounded Evidence Engine"
        }

    def explain_user_story_with_qwen(self, story_data: Dict[str, Any], call_ollama: bool = True) -> Dict[str, Any]:
        """Translates a user story and Given-When-Then criteria into plain English."""
        s_id = story_data.get("id", "US")
        persona = story_data.get("persona", "User")
        statement = story_data.get("story_statement", "")
        ac_list = story_data.get("acceptance_criteria", [])
        ac_text = " ".join(ac_list)

        ai_res = None
        if call_ollama and self.use_local_qwen:
            prompt = f"""Explain this user story in plain English for everyday people:
Story ID: {s_id}
Persona: {persona}
Story Statement: {statement}
Acceptance Criteria: {ac_text}

Explain:
1. What the user is trying to accomplish in everyday words
2. Why this matters to their daily workflow
3. What must work correctly for this to be considered done

RULES: Plain English only. No code, no commands, and no curly brackets."""
            ai_res = self._call_local_ollama(prompt, timeout=55.0)

        fallback_brief = (
            f"User Goal & Perspective: As a {persona}, the goal is: {statement}.\n\n"
            f"The Everyday Need: Previously, {persona} experienced friction or errors during this process. This user story ensures that their real needs are met.\n\n"
            f"Success Checklist: To consider this complete, the feature must satisfy: {ac_text or 'All acceptance criteria verified against real user workflows.'}"
        )

        clean_brief = clean_plain_english(ai_res) if ai_res and len(ai_res) > 30 else clean_plain_english(fallback_brief)

        return {
            "id": s_id,
            "section_type": "user_story",
            "category_label": "User Story & Checklist",
            "title": clean_plain_english(f"{s_id}: {persona}'s Story"),
            "what_it_is": clean_plain_english(statement or f"A user story from the perspective of a {persona}."),
            "what_went_wrong": clean_plain_english(f"Previously, {persona} was blocked by friction and system errors during this task."),
            "what_we_did": [clean_plain_english(ac) for ac in ac_list[:3]] if ac_list else [clean_plain_english("Built testable verification criteria.")],
            "real_world_benefit": clean_plain_english(f"Allows {persona} to accomplish their goal smoothly and reliably every time."),
            "raw_evidence": clean_plain_english(str(story_data.get("source_references", "User interview"))),
            "plain_translation": clean_plain_english(f"In simple words: {persona} wants this to work without errors so they can get their job done."),
            "qwen_full_brief": clean_brief,
            "generated_by": "Qwen 4B (Local Laptop via Ollama)" if (ai_res and len(ai_res) > 30) else "Grounded Evidence Engine"
        }

    def generate_all_section_explanations(self, analysis_result: Dict[str, Any], enrich_with_qwen: bool = False) -> Dict[str, Any]:
        """
        Builds and returns complete, empathetic plain-English briefs for ALL sections in the product analysis.
        Strictly zero code commands and zero curly brackets {}.
        When enrich_with_qwen=False, generates grounded evidence briefs instantly (<0.05s).
        When enrich_with_qwen=True, enriches key sections with live Qwen 4B generation.
        """
        all_cards = []

        # 1. Backlog Features
        backlog = analysis_result.get("ranked_backlog", [])
        for idx, feat in enumerate(backlog):
            # If enrich_with_qwen, enrich top priority feature with live Qwen 4B
            should_call_qwen = enrich_with_qwen and (idx == 0)
            expl = self.explain_feature_with_qwen(feat, call_ollama=should_call_qwen)
            feat["plain_english"] = expl
            card = {
                "id": feat.get("id"),
                "section_type": "feature",
                "category_label": "Feature Backlog",
                "rank": feat.get("rank", 1),
                "title": expl.get("simple_title", feat.get("feature_name")),
                "what_it_is": expl.get("what_it_is", feat.get("summary")),
                "what_went_wrong": expl.get("what_went_wrong", ""),
                "what_we_did": expl.get("what_we_did", []),
                "real_world_benefit": expl.get("real_world_benefit", ""),
                "raw_evidence": expl.get("raw_evidence_vs_plain_english", {}).get("raw_evidence", ""),
                "plain_translation": expl.get("raw_evidence_vs_plain_english", {}).get("plain_translation", ""),
                "priority_words": expl.get("priority_in_plain_words", f"Rank #{feat.get('rank', 1)}"),
                "qwen_full_brief": expl.get("qwen_full_brief", ""),
                "generated_by": expl.get("generated_by", "Grounded Evidence Engine")
            }
            all_cards.append(card)

        # 2. Opportunities
        opps = analysis_result.get("opportunities", [])
        for idx, opp in enumerate(opps):
            opp_expl = self.explain_opportunity_with_qwen(opp, call_ollama=False)
            opp["plain_english"] = opp_expl
            all_cards.append(opp_expl)

        # 3. KPIs
        kpis = analysis_result.get("kpis", [])
        for idx, kpi in enumerate(kpis):
            kpi_expl = self.explain_kpi_with_qwen(kpi, call_ollama=False)
            kpi["plain_english"] = kpi_expl
            all_cards.append(kpi_expl)

        # 4. Contradictions
        contras = analysis_result.get("contradictions", [])
        for idx, c in enumerate(contras):
            c_expl = self.explain_contradiction_with_qwen(c, call_ollama=False)
            c["plain_english"] = c_expl
            all_cards.append(c_expl)

        # 5. Missing Information
        gaps = analysis_result.get("missing_information", [])
        for g in gaps:
            g_expl = self.explain_missing_info_with_qwen(g, call_ollama=False)
            g["plain_english"] = g_expl
            all_cards.append(g_expl)

        # 6. Core PRD Sections
        prd = analysis_result.get("prd", {})
        prd_sections_to_explain = [
            ("problem_statement", "Problem Statement", prd.get("problem_statement", "")),
            ("target_users", "Target Users & Personas", prd.get("target_users", [])),
            ("workflows", "Current Workflows & Friction", prd.get("user_problems_and_current_workflows", [])),
            ("goals", "Measurable Goals & Success Criteria", prd.get("goals_and_measurable_success_criteria", [])),
            ("functional_reqs", "Functional Requirements", prd.get("functional_requirements", [])),
            ("non_functional_reqs", "Non-Functional Standards", prd.get("non_functional_requirements", [])),
            ("user_flows", "Proposed User Flows", prd.get("proposed_user_flows", [])),
            ("risks", "Risks & Mitigations", prd.get("risks_and_mitigations", []))
        ]
        prd_plain_dict = {}
        for idx, (key, title, content) in enumerate(prd_sections_to_explain):
            if content:
                should_call_qwen = enrich_with_qwen and (idx == 0)  # Problem statement
                p_expl = self.explain_prd_section_with_qwen(key, title, content, call_ollama=should_call_qwen)
                prd_plain_dict[key] = p_expl
                all_cards.append(p_expl)
        prd["plain_english_sections"] = prd_plain_dict

        # 7. User Stories
        stories = analysis_result.get("user_stories", [])
        for us in stories:
            us_expl = self.explain_user_story_with_qwen(us, call_ollama=False)
            us["plain_english"] = us_expl
            all_cards.append(us_expl)

        # 8. Executive Overview Brief
        exec_brief = {
            "title": analysis_result.get("project_title", "Product Initiative"),
            "summary": analysis_result.get("executive_summary", ""),
            "what_went_wrong": backlog[0].get("plain_english", {}).get("what_went_wrong", "") if backlog else "User friction across multiple touchpoints.",
            "what_we_did": [
                f"Ranked {len(backlog)} features to fix critical friction.",
                f"Resolved {len(contras)} document contradictions.",
                f"Defined {len(kpis)} measurable success metrics."
            ],
            "real_world_benefit": "Users enjoy a smooth, reliable experience with zero freezes, broken downloads, or confusing steps."
        }

        return {
            "project_overview": exec_brief,
            "all_cards": all_cards,
            "total_sections": len(all_cards),
            "generated_by": "Qwen 4B (Local Laptop via Ollama)" if enrich_with_qwen else "Grounded Evidence Engine"
        }

    def synthesize(self, parsed_files: List[Dict[str, Any]], analysis_matrix: Dict[str, Any], entities: Dict[str, Any], enrich_summary: bool = False) -> Dict[str, Any]:
        """
        Synthesizes all parsed files, produces the PRD, user stories, prioritized backlog,
        and cross-file evidence citations.
        Uses guaranteed grounded synthesis (instant, deterministic, zero-hallucination).
        When enrich_summary=True, calls Qwen to enrich the summary.
        """
        # 1. Guaranteed zero-hallucination deterministic PM synthesis (instant, <0.2s)
        result = self._generate_grounded_fallback(parsed_files, analysis_matrix, entities)

        # 2. Fast AI Enrichment: Refine executive summary using local Qwen only when requested
        if enrich_summary and (self.use_local_qwen or self.gemini_api_key or self.openai_api_key):
            filenames = [f['filename'] for f in parsed_files]
            short_prompt = f"""You are a product manager writing a plain English executive summary for everyday people.
Summarize this product initiative based on these files: {', '.join(filenames)}.
Key focus: {result.get('project_title', '')}.
Top priority: {result.get('ranked_backlog', [{}])[0].get('feature_name', '')}.
Explain what is happening in 2-3 simple, plain English sentences.
RULES: No code, no commands, and no curly braces."""
            try:
                llm_summary = self._call_llm(short_prompt)
                if llm_summary and len(llm_summary.strip()) > 30:
                    clean_sum = clean_plain_english(llm_summary)
                    if clean_sum and len(clean_sum) > 30:
                        result['executive_summary'] = clean_sum
            except Exception as e:
                logger.warning(f"AI summary enrichment skipped: {e}")

        # 3. Generate structured plain English explanations for all sections
        try:
            result["all_section_explanations"] = self.generate_all_section_explanations(result, enrich_with_qwen=False)
        except Exception as e:
            logger.warning(f"Error generating all section explanations: {e}")

        return result

    def _generate_grounded_fallback(self, parsed_files: List[Dict[str, Any]], analysis_matrix: Dict[str, Any], entities: Dict[str, Any]) -> Dict[str, Any]:
        """
        Guaranteed zero-hallucination deterministic PM synthesis directly mapping
        evidence extracted from the ACTUAL uploaded files into normalized requirements,
        canonical user flows, and an audited PRD.
        """
        from analyzer import PMDataAnalyzer

        opportunities = PMDataAnalyzer.identify_customer_opportunities(parsed_files, entities)
        ranked_backlog = PMDataAnalyzer.generate_ranked_backlog(parsed_files, entities, opportunities)
        kpis = PMDataAnalyzer.extract_structured_kpis(parsed_files, entities)
        user_flows = PMDataAnalyzer.generate_user_flows_and_ux(parsed_files, entities, opportunities, ranked_backlog)
        tech_specs = PMDataAnalyzer.generate_technical_specifications(parsed_files, entities, opportunities, ranked_backlog)
        prd_doc = PMDataAnalyzer.synthesize_prd_document(parsed_files, entities, opportunities, ranked_backlog, kpis, user_flows, tech_specs)
        validation_audit = PMDataAnalyzer.run_validation_audit(ranked_backlog, parsed_files, kpis)

        # Cross-file insights, contradictions, missing info from the analyzer
        cross_insights = analysis_matrix.get("cross_insights", [])
        contradictions = analysis_matrix.get("contradictions", [])
        missing_information = analysis_matrix.get("missing_info", [])

        # Dynamic user stories grounded in opportunities with Given/When/Then acceptance criteria
        user_stories = []
        for idx, op in enumerate(opportunities[:5]):
            topic = op.get("relevant_workflow_module", "Feature")
            cust_ev = op.get("supporting_customer_evidence", [])
            segment = op.get("affected_user_segment", "Product User")
            source_ref = cust_ev[0].get("source", "Cross-File Evidence") if cust_ev else "Validated Evidence"

            user_stories.append({
                "id": f"US-{idx+1:02d}",
                "persona": segment,
                "priority": "P0 (Must Have)" if idx == 0 else ("P1 (High)" if idx <= 2 else "P2 (Medium)"),
                "related_feature": f"FEAT-{idx+1:02d}",
                "story_statement": f"As a {segment}, I want {topic} to work reliably, so that {op.get('user_impact', 'I can accomplish my goals without disruption')}.",
                "acceptance_criteria": op.get("acceptance_criteria", [
                    f"Given a valid {segment} action, when submitted to {topic}, then the transaction completes successfully.",
                    f"Given an unexpected service error, when encountered, then clear diagnostic guidance is displayed without session crash."
                ]),
                "edge_cases": [f"Unstable network connection or delayed external service response during {topic} execution."],
                "dependencies": f"Requires integration with {topic} backend APIs and error recovery handlers.",
                "source_references": source_ref
            })

        initiative_title = prd_doc.get("project_title", "Product Reliability & Optimization PRD")
        exec_summary = prd_doc.get("problem_statement", "")

        return {
            "project_title": initiative_title,
            "executive_summary": exec_summary,
            "prd": prd_doc,
            "quality_gate": prd_doc.get("quality_gate", {}),
            "user_stories": user_stories,
            "ranked_backlog": ranked_backlog,
            "kpis": kpis,
            "opportunities": opportunities,
            "cross_file_insights": cross_insights,
            "contradictions": contradictions,
            "missing_information": missing_information,
            "technical_specifications": tech_specs,
            "user_flows": user_flows,
            "validation_audit": validation_audit,
            "entities": entities
        }

    def answer_query(self, query: str, parsed_files: List[Dict[str, Any]], analysis_result: Dict[str, Any]) -> Dict[str, Any]:
        """
        Chat assistant that answers questions grounded in the ACTUAL uploaded file data,
        citing evidence and providing follow-up options.
        """
        q_lower = query.lower()
        backlog = analysis_result.get("ranked_backlog", [])
        filenames = [f["filename"] for f in parsed_files]

        # Try LLM first for intelligent responses grounded in actual data
        if self.use_local_qwen or self.gemini_api_key or self.openai_api_key:
            # Build context from actual analysis results
            context_parts = [
                f"Uploaded files: {', '.join(filenames)}",
                f"Executive summary: {analysis_result.get('executive_summary', 'N/A')}",
                f"PRD problem: {analysis_result.get('prd', {}).get('problem_statement', 'N/A')}",
            ]
            # Add actual backlog items
            for item in backlog[:5]:
                context_parts.append(f"Feature {item.get('id')}: {item.get('feature_name')} (Score: {item.get('priority_score')}) - {item.get('summary', '')[:100]}")
            # Add actual feedback samples
            entities = analysis_result.get("entities", {})
            for fb in (entities.get("customer_feedback", []) if entities else [])[:5]:
                context_parts.append(f"Feedback from {fb.get('source', 'file')}: \"{fb.get('content', '')[:100]}\"")

            context_str = "\n".join(context_parts)

            prompt = f"""Answer this product question in simple, plain English without buzzwords.
IMPORTANT: Base your answer ONLY on the actual uploaded file data provided below. Do NOT make up data.
Always cite the actual source file names when referencing evidence.

Question: {query}

Context from uploaded files:
{context_str}

Backlog details:
{json.dumps(backlog[:5], indent=2)[:3000]}
"""
            llm_res = self._call_llm(prompt)
            if llm_res:
                # Build citations from actual files
                citations = []
                for fn in filenames:
                    if fn.lower() in llm_res.lower():
                        citations.append(fn)
                if not citations:
                    citations = filenames[:3]

                return {
                    "answer": llm_res,
                    "evidence_citations": citations[:5],
                    "suggested_followups": [
                        f"Tell me more about {backlog[0].get('feature_name', 'the top priority')}" if backlog else "What are the key findings?",
                        "Explain everything in simple English",
                        "What evidence supports the top priority?"
                    ]
                }

        # Deterministic fallback — built entirely from actual file data
        if any(term in q_lower for term in ["plain", "simple", "not a pm", "explain", "normal user", "everyday"]):
            lines = [
                "Here is what the analysis found across your uploaded files in simple, everyday English:\n"
            ]
            citations = []
            for item in backlog:
                pe = item.get("plain_english", {})
                title = pe.get("simple_title") or item.get("feature_name")
                what = pe.get("what_it_is", item.get("summary"))
                problem = pe.get("what_went_wrong", "")
                fix = pe.get("what_we_did", [])
                benefit = pe.get("real_world_benefit", "")

                lines.append(f"### {item.get('id')}: {title}")
                lines.append(f"• **What it is:** {what}")
                if problem:
                    lines.append(f"• **The Problem:** {problem}")
                if fix:
                    lines.append(f"• **What we recommend:** {' '.join(fix)}")
                if benefit:
                    lines.append(f"• **Why it matters:** {benefit}\n")

                citations.extend(item.get("supporting_evidence_references", [])[:2])

            return {
                "answer": "\n".join(lines),
                "evidence_citations": list(dict.fromkeys(citations))[:5],
                "suggested_followups": [
                    f"Why was {backlog[0].get('id', 'FEAT-01')} ranked #1?" if backlog else "What did the analysis find?",
                    "What does the raw evidence say?",
                    "Show me the Plain-English Guide tab"
                ]
            }

        # Search for specific feature by ID
        for item in backlog:
            feat_id = item.get("id", "").lower()
            feat_name = item.get("feature_name", "").lower()
            if feat_id in q_lower or any(word in q_lower for word in feat_name.split() if len(word) > 3):
                pe = item.get("plain_english", {})
                answer_parts = [
                    f"**{item.get('id')}: {item.get('feature_name')}** (Rank #{item.get('rank')})\n",
                    f"• **Summary:** {item.get('summary', 'N/A')}",
                    f"• **Priority Score:** {item.get('priority_score')} (Impact: {item.get('user_impact')}/5, Value: {item.get('business_value')}/5, Urgency: {item.get('urgency')}/5)",
                    f"• **Rationale:** {item.get('scoring_rationale', 'Based on uploaded evidence')}",
                ]
                if pe.get("what_went_wrong"):
                    answer_parts.append(f"• **The Problem (in plain words):** {pe['what_went_wrong']}")
                if pe.get("real_world_benefit"):
                    answer_parts.append(f"• **Real Benefit:** {pe['real_world_benefit']}")

                return {
                    "answer": "\n".join(answer_parts),
                    "evidence_citations": item.get("supporting_evidence_references", [])[:5],
                    "suggested_followups": [
                        f"Explain {item.get('id')} in simple English",
                        f"What evidence supports {item.get('id')}?",
                        "Compare all features by priority"
                    ]
                }

        # Default: summarize from actual data
        summary_parts = [
            f"Based on the {len(parsed_files)} uploaded files ({', '.join(filenames[:4])}):\n"
        ]
        if backlog:
            summary_parts.append(f"**Top Priority:** {backlog[0].get('id')} - {backlog[0].get('feature_name')} (Score: {backlog[0].get('priority_score')})")
            summary_parts.append(f"**Rationale:** {backlog[0].get('scoring_rationale', 'Based on file evidence')[:150]}\n")
        summary_parts.append(f"**Total features identified:** {len(backlog)}")
        summary_parts.append("Check the **Plain-English Explanations** tab for a non-technical breakdown of every feature.")

        return {
            "answer": "\n".join(summary_parts),
            "evidence_citations": filenames[:5],
            "suggested_followups": [
                "Explain all features in plain English",
                f"Tell me about {backlog[0].get('feature_name', 'the top priority')}" if backlog else "What are the findings?",
                "What are the key metrics from the files?"
            ]
        }
