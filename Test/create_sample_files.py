import fitz
import json

def create_samples():
    # 1. Payment_Gateway_PRD.pdf
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((40, 50), """KEEL PRODUCT REQUIREMENTS DOCUMENT: PAYMENT GATEWAY v3.1
Target Module: Payment & Checkout Engine
Author: Product & QA Engineering

1. SUMMARY
This document outlines the core functional and non-functional requirements for the Payment Gateway integration, supporting Credit/Debit Cards, UPI, Netbanking, Webhooks, and automatic retry mechanisms.

2. REQUIREMENTS MATRIX:
[REQ-001] Successful card payment (Visa)
- The system must validate 16-digit card number using Luhn algorithm.
- Direct to 3D Secure verification flow.
- Record successful transaction with authorization code.

[REQ-002] Payment with invalid card number
- System must reject card numbers failing Luhn check.
- Immediate inline error message: 'Invalid card number'.
- Do not make external gateway request for malformed numbers.

[REQ-003] UPI payment success flow
- Generate unique dynamic QR code and VPA intent URL.
- Support deep linking for mobile apps.
- Poll callback status every 2 seconds until approved.

[REQ-004] Retry after failed payment
- On network timeout or soft decline (insufficient funds / processor timeout), present 'Retry Payment' button.
- Limit automatic retries to maximum 3 attempts with exponential backoff.

[REQ-005] Refund to original payment method
- API endpoint /v1/payments/refund must accept transactionId and reason.
- Process refund through gateway and credit account within 5-7 business days.

[REQ-006] Webhook signature validation
- All inbound gateway webhook notifications must be signed with HMAC-SHA256.
- Reject requests with invalid or missing X-Webhook-Signature headers.

[REQ-007] Concurrent payment request
- System must enforce idempotency keys on payment submissions.
- Prevent duplicate debit when multiple submissions occur within 500ms.

[REQ-008] Payment timeout handling
- If payment response is not received within 90 seconds, flag transaction as 'PENDING_TIMEOUT'.
- Terminate checkout session gracefully and initiate automated reconciliation.""")
    doc.save("sample_docs/Payment_Gateway_PRD.pdf")
    doc.close()

    # 2. User_Stories_v2.pdf
    doc2 = fitz.open()
    page2 = doc2.new_page()
    page2.insert_text((40, 50), """KEEL SPRINT BACKLOG: USER STORIES v2.0
Epic: Core Payment & Checkout Journey

US-101: As a shopper, I want to pay with Visa credit card so that I can buy items quickly.
Acceptance Criteria:
- Accepts Visa cards with CVV & expiry check.
- 3DS challenge authentication dialog modal.
- Generates downloadable receipt.

US-102: As a shopper, I want clear feedback when my card details are incorrect.
Acceptance Criteria:
- Red border on invalid inputs.
- Meaningful error message.

US-103: As a mobile shopper, I want UPI instant intent pay.
Acceptance Criteria:
- One-tap redirect to GooglePay / PhonePe / Paytm.
- Auto-redirect upon transaction completion.

US-104: As a merchant, I want automated webhooks for charge updates.
Acceptance Criteria:
- Delivery within 500ms of status transition.
- Secure HMAC SHA-256 header.
""")
    doc2.save("sample_docs/User_Stories_v2.pdf")
    doc2.close()

    # 3. API_Docs.yaml
    with open("sample_docs/API_Docs.yaml", "w", encoding="utf-8") as f:
        f.write("""openapi: 3.0.3
info:
  title: KEEL Payment Processing & Webhook API
  version: 3.1.0
  description: High-throughput payment processing endpoints
paths:
  /v1/payments/charge:
    post:
      summary: Execute card or alternate payment charge
      operationId: chargePayment
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - amount
                - currency
                - payment_method
              properties:
                amount:
                  type: integer
                  description: Amount in minor currency units (cents/paise)
                currency:
                  type: string
                  enum: [USD, EUR, GBP, INR]
                payment_method:
                  type: object
                  properties:
                    type:
                      type: string
                      enum: [card, upi, netbanking]
                    card_number:
                      type: string
                    exp_month:
                      type: integer
                    exp_year:
                      type: integer
                    cvv:
                      type: string
      responses:
        '200':
          description: Charge authorized successfully
        '400':
          description: Validation error or invalid card
        '402':
          description: Card declined
        '504':
          description: Gateway timeout
  /v1/payments/refund:
    post:
      summary: Initiate refund for charge
      operationId: processRefund
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [charge_id, amount]
              properties:
                charge_id:
                  type: string
                amount:
                  type: integer
                reason:
                  type: string
      responses:
        '200':
          description: Refund initiated
  /v1/webhooks/listener:
    post:
      summary: Inbound webhook notification receiver
      parameters:
        - name: X-Keel-Signature
          in: header
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Webhook acknowledged
        '401':
          description: Invalid signature
""")

    # 4. UI_Flows.fig
    figma_spec = {
        "format": "figma_export_v1",
        "file_name": "UI_Flows_Checkout_v3.fig",
        "screens": [
            {
                "name": "Checkout - Payment Details",
                "components": ["Header", "OrderSummary", "CardNumberInput", "ExpiryInput", "CVVInput", "SubmitPayButton"],
                "actions": ["Enter Card Info", "Click Pay Now"]
            },
            {
                "name": "3D Secure Challenge Modal",
                "components": ["BankLogo", "OTPInputField", "ResendTimer", "ConfirmButton", "CancelLink"],
                "actions": ["Enter OTP 123456", "Submit Verification"]
            },
            {
                "name": "Payment Status - Success",
                "components": ["SuccessCheckmarkIcon", "OrderNumberDisplay", "DownloadReceiptButton", "ReturnToShopLink"],
                "actions": ["View Invoice", "Continue"]
            },
            {
                "name": "Payment Status - Failure & Retry",
                "components": ["ErrorAlertBanner", "RetryPaymentButton", "ChangePaymentMethodButton"],
                "actions": ["Click Retry", "Switch to UPI"]
            }
        ]
    }
    with open("sample_docs/UI_Flows.fig", "w", encoding="utf-8") as f:
        json.dump(figma_spec, f, indent=2)

    print("All sample files generated successfully.")

if __name__ == "__main__":
    create_samples()
