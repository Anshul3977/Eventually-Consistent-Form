import React, { useState, useRef, useCallback, useEffect } from 'react';
import { submitTransaction } from '../services/mockApi';
import { TransactionStatus, PaymentFormData, ApiError, LogEntry } from '../types';
import { Button } from './Button';
import { StatusBadge } from './StatusBadge';

// Helper to generate UUIDs
const generateUUID = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older environments
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export const TransactionForm: React.FC = () => {
  // --- UI State ---
  const [formData, setFormData] = useState<PaymentFormData>({ email: '', amount: '' });
  const [status, setStatus] = useState<TransactionStatus>('idle');
  const [retryCount, setRetryCount] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  // --- Refs for "Defensive Coding" & Race Conditions ---
  
  // 1. activeRequestId:
  // Tracks the ID of the *current* user-initiated submission.
  // We use this to implement the "Guard against out-of-order responses" pattern.
  const activeRequestId = useRef<string | null>(null);

  // 2. timeoutRef:
  // Tracks any active setTimeout for retries so we can clear it if the component unmounts.
  const timeoutRef = useRef<number | undefined>(undefined);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [{
      id: generateUUID(),
      timestamp: new Date(),
      message,
      type
    }, ...prev]);
  };

  const handleReset = () => {
    // Cancel any pending operations logic-wise
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    
    // Invalidate current request ID so any late returning promises are ignored
    activeRequestId.current = null; 
    
    setFormData({ email: '', amount: '' });
    setStatus('idle');
    setRetryCount(0);
    setLogs([]);
    addLog('Form reset by user', 'info');
  };

  // The recursive retry logic
  const executeTransaction = useCallback(async (
    requestId: string, 
    idempotencyKey: string, 
    data: PaymentFormData, 
    attempt: number
  ) => {
    
    // GUARD: Race Condition Check
    // If the activeRequestId has changed (user reset or submitted again), ignore this execution.
    if (activeRequestId.current !== requestId) {
      console.log('Ignoring stale/out-of-order response');
      return;
    }

    try {
      if (attempt > 1) {
        setStatus('retrying');
        setRetryCount(attempt - 1);
        addLog(`Attempt ${attempt}: Retrying transaction...`, 'warning');
      } else {
        addLog(`Attempt ${attempt}: Sending request to API...`, 'info');
      }

      // Call API
      const result = await submitTransaction(data.email, parseFloat(data.amount), idempotencyKey);

      // GUARD: Check again after await (Crucial for out-of-order responses)
      if (activeRequestId.current !== requestId) return;

      // Success Path
      setStatus('success');
      addLog(`Success! Transaction ID: ${result.transactionId}`, 'success');

    } catch (error: any) {
      // GUARD: Check again after await
      if (activeRequestId.current !== requestId) return;

      const apiError = error as ApiError;

      // Retry Logic (Only on 503)
      if (apiError.status === 503 && attempt <= 3) {
        // Exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, attempt - 1) * 1000; 
        
        addLog(`Error 503 received. Retrying in ${delay}ms...`, 'warning');
        
        timeoutRef.current = window.setTimeout(() => {
          executeTransaction(requestId, idempotencyKey, data, attempt + 1);
        }, delay);
      } else {
        // Permanent Fail
        setStatus('failed');
        addLog(`Transaction Failed: ${apiError.message || 'Unknown error'}`, 'error');
      }
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Generate IDs
    const newRequestId = generateUUID(); // Tracks this specific click flow (local state)
    const idempotencyKey = generateUUID();  // Sent to server to prevent duplicates (business logic)

    // 2. Update Refs
    activeRequestId.current = newRequestId;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    // 3. Update UI
    setStatus('pending');
    setRetryCount(0);
    setLogs([]); 
    addLog(`Starting new transaction. Idempotency Key: ${idempotencyKey.slice(0,8)}...`, 'info');

    // 4. Start Process
    executeTransaction(newRequestId, idempotencyKey, formData, 1);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const isInteracting = status === 'pending' || status === 'retrying';

  return (
    <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10 border border-gray-100">
      <form className="space-y-6" onSubmit={handleSubmit}>
        
        {/* Email Input */}
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">
            Email address
          </label>
          <div className="mt-1">
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={isInteracting || status === 'success'}
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-50 disabled:text-gray-500"
            />
          </div>
        </div>

        {/* Amount Input */}
        <div>
          <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
            Amount (USD)
          </label>
          <div className="mt-1 relative rounded-md shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span className="text-gray-500 sm:text-sm">$</span>
            </div>
            <input
              type="number"
              name="amount"
              id="amount"
              required
              min="1"
              disabled={isInteracting || status === 'success'}
              value={formData.amount}
              onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
              className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-7 pr-12 sm:text-sm border-gray-300 rounded-md disabled:bg-gray-50 disabled:text-gray-500"
              placeholder="0.00"
            />
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <span className="text-gray-500 sm:text-sm">USD</span>
            </div>
          </div>
        </div>

        {/* Status Indicators */}
        <StatusBadge status={status} />

        {/* Actions */}
        <div className="flex gap-3">
          {status !== 'success' && (
            <Button 
              type="submit" 
              isLoading={isInteracting}
              disabled={status === 'failed'}
            >
              {isInteracting 
                ? (status === 'retrying' ? `Retrying (${retryCount}/3)...` : 'Processing...') 
                : (status === 'failed' ? 'Failed' : 'Pay Now')
              }
            </Button>
          )}
          
          {(status === 'success' || status === 'failed') && (
            <Button type="button" variant="secondary" onClick={handleReset}>
              Reset Form
            </Button>
          )}
        </div>
      </form>

      {/* Activity Log (Demo Purposes) */}
      <div className="mt-8 pt-6 border-t border-gray-100">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Transaction Log
        </h3>
        <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-gray-300 h-48 overflow-y-auto space-y-2">
          {logs.length === 0 && <span className="text-gray-600 italic">Waiting for input...</span>}
          {logs.map(log => (
            <div key={log.id} className="flex gap-2">
              <span className="text-gray-500 flex-shrink-0">
                [{log.timestamp.toLocaleTimeString([], { hour12: false, fractionalSecondDigits: 3 } as any)}]
              </span>
              <span className={`
                ${log.type === 'error' ? 'text-red-400' : ''}
                ${log.type === 'success' ? 'text-green-400' : ''}
                ${log.type === 'warning' ? 'text-yellow-400' : ''}
              `}>
                {log.message}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};