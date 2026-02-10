export type TransactionStatus = 
  | 'idle' 
  | 'pending' 
  | 'retrying' 
  | 'success' 
  | 'failed';

export interface PaymentFormData {
  email: string;
  amount: string; // Keeping as string for input handling, converted to number for API
}

export interface ApiResponse {
  success: boolean;
  message: string;
  transactionId?: string;
}

export interface ApiError {
  status: number;
  message: string;
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
}