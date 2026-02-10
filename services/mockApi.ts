import { ApiResponse, ApiError } from '../types';

/**
 * Simulates a payment processing API.
 * 
 * Behavior:
 * - 40% Chance: Immediate Success (200)
 * - 30% Chance: Temporary Failure (503) - Triggers retry logic
 * - 20% Chance: Delayed Success (200) - Simulates network latency
 * - 10% Chance: Permanent Failure (400) - Invalid data simulation
 */
export const submitTransaction = async (
  email: string, 
  amount: number, 
  idempotencyKey: string
): Promise<ApiResponse> => {
  console.log(`[MockAPI] Received request. Key: ${idempotencyKey}`);

  // Simulate network latency (minimum 500ms)
  await new Promise(resolve => setTimeout(resolve, 500));

  const randomOutcome = Math.random();

  // 1. Simulate 503 Service Unavailable (30% chance)
  if (randomOutcome < 0.3) {
    throw {
      status: 503,
      message: 'Service Temporarily Unavailable',
    } as ApiError;
  }

  // 2. Simulate Long Network Delay (20% chance)
  if (randomOutcome < 0.5) {
    console.log('[MockAPI] Simulating network delay...');
    await new Promise(resolve => setTimeout(resolve, 4000)); // 4s delay
  }

  // 3. Simulate Validation Error (10% chance)
  if (randomOutcome < 0.6) {
    throw {
      status: 400,
      message: 'Payment Declined: Insufficient Funds',
    } as ApiError;
  }

  // 4. Success (Remaining 40% + the delayed 20% eventually succeed here)
  return {
    success: true,
    message: 'Transaction Processed Successfully',
    transactionId: `txn_${Math.random().toString(36).substring(7)}`,
  };
};