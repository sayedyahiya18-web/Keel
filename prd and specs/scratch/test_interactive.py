from playwright.sync_api import sync_playwright

def test():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1536, "height": 864})
        page.goto("http://127.0.0.1:8001/")
        page.wait_for_timeout(1000)

        # 1. Test "Use this version"
        page.click("#btnUseThisVersion")
        page.wait_for_timeout(300)
        text = page.inner_text("#secProblemText")
        assert "Students and parents face frequent payment failures" in text
        print("[PASS] 'Use this version' successfully updated Section 1 Problem statement")

        # 2. Test switching to Student Portal
        page.click("[data-doc-id='student-portal']")
        page.wait_for_timeout(300)
        title = page.inner_text("#activeDocTitle")
        assert "Student Portal" in title
        print(f"[PASS] Document switching works! Switched to: {title}")

        # 3. Test User Flow subtab
        page.click("[data-subtab='user-flow']")
        page.wait_for_timeout(400)
        assert page.is_visible("#userFlowMermaid")
        print("[PASS] User Flow interactive flowchart tab active")

        # 4. Switch back to Payment Gateway
        page.click("[data-doc-id='payment-gateway']")
        page.click("[data-subtab='document']")
        page.wait_for_timeout(300)
        title2 = page.inner_text("#activeDocTitle")
        assert "Payment Gateway" in title2
        print(f"[PASS] Switched back to: {title2}")

        # 5. Test Quick Prompts in Copilot
        page.click("#btnGenStories")
        page.wait_for_timeout(500)
        chat_content = page.inner_text("#dynamicChatMessages")
        assert "US-101" in chat_content or "User Stories" in chat_content
        print("[PASS] PRD Copilot real-time query and generation works!")

        page.screenshot(path="scratch/final_verified_ui.png")
        print("[PASS] Final verified screenshot captured at scratch/final_verified_ui.png")
        browser.close()

if __name__ == "__main__":
    test()
