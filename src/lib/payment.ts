import type { CustomerDetails, PaymentMethod } from "@/types";

export interface PaymentIntentRequest {
  amount: number;
  currency: string;
  customer: CustomerDetails;
  method: PaymentMethod;
  bookingReference: string;
}

export interface PaymentIntentResult {
  success: boolean;
  transactionId: string;
  provider: "demo_stripe" | "demo_razorpay" | "demo_wallet";
  error?: string;
}

/**
 * Modular payment processor interface.
 * Swap DemoPaymentProcessor with StripePaymentProcessor or RazorpayPaymentProcessor
 * when connecting a live backend.
 */
export interface PaymentProcessor {
  processPayment(req: PaymentIntentRequest): Promise<PaymentIntentResult>;
}

class DemoPaymentProcessor implements PaymentProcessor {
  async processPayment(req: PaymentIntentRequest): Promise<PaymentIntentResult> {
    // Simulate realistic payment gateway latency
    await new Promise((resolve) => setTimeout(resolve, 1100));

    if (req.amount <= 0) {
      return {
        success: false,
        transactionId: "",
        provider: "demo_stripe",
        error: "Invalid order amount.",
      };
    }

    const provider =
      req.method === "upi"
        ? "demo_razorpay"
        : req.method === "apple_pay"
          ? "demo_wallet"
          : "demo_stripe";

    const randomHex = Math.random().toString(16).slice(2, 10).toUpperCase();
    return {
      success: true,
      transactionId: `TXN-${randomHex}`,
      provider,
    };
  }
}

export const paymentProcessor: PaymentProcessor = new DemoPaymentProcessor();
