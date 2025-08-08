// Payment service for handling Razorpay payments
import { paymentApi } from './api';

export interface PaymentOrder {
  orderId: string;
  amount: number;
  currency: string;
}

// Create a payment order
export async function createPaymentOrder(amount: number): Promise<PaymentOrder> {
  try {
    const order = await paymentApi.createOrder(amount);
    return {
      orderId: order.order_id,
      amount: order.amount,
      currency: order.currency,
    };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to create payment order');
  }
}

// Verify a payment
export async function verifyPayment(
  orderId: string,
  paymentId: string,
  signature: string
): Promise<boolean> {
  try {
    await paymentApi.verifyPayment(orderId, paymentId, signature);
    return true;
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to verify payment');
  }
}

// Initialize Razorpay
export function initRazorpay(callback: () => void): void {
  if (typeof window !== 'undefined' && !(window as any).Razorpay) {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = callback;
    document.body.appendChild(script);
  } else {
    callback();
  }
}

// Open Razorpay payment modal
export function openRazorpayCheckout(options: {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: any) => void;
  prefill: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme: {
    color: string;
  };
}): void {
  if (typeof window !== 'undefined' && (window as any).Razorpay) {
    const rzp = new (window as any).Razorpay(options);
    rzp.open();
  } else {
    throw new Error('Razorpay not initialized');
  }
}