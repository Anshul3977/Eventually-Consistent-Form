import React from 'react';
import { TransactionForm } from './components/TransactionForm';

function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center mb-6">
          <div className="h-12 w-12 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
            <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          Secure Payment
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Demonstration of <span className="font-medium text-indigo-600">Idempotency</span> & <span className="font-medium text-indigo-600">Eventual Consistency</span>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <TransactionForm />
        
        <div className="mt-6 text-center text-xs text-gray-400 max-w-xs mx-auto">
          <p>
            The Mock API randomly returns 200 OK, 503 Unavailable (triggering retries), or delays response.
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;