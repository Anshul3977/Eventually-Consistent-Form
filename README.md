# ReliableForm – Eventually Consistent Form

## Overview

This app demonstrates how to build a reliable user-facing form in the presence of eventual consistency, temporary failures, and out-of-order responses.

## State Machine

```
idle
 → pending
   → success
   → retrying (on 503)
     → success
     → failed (after retry limit)
```

The UI always reflects the current state and never blocks the user indefinitely.

## Retry Logic

*   **Retries occur only on temporary failures (503)**
*   **Maximum of 3 retries**
*   **Uses exponential backoff** (1s, 2s, 4s)
*   **Prevents infinite retry loops**

## Duplicate Prevention

*   Submit button is disabled while a request is in-flight
*   Each submission generates a **client-side idempotency key**
*   Responses not matching the latest request ID are ignored
*   **This guarantees the user never sees duplicate records**

## Handling Delayed & Out-of-Order Responses

*   The UI tracks the currently **active request ID**
*   Late responses from older requests are discarded
*   Only the most recent request is allowed to update state
*   This ensures correctness even when the server responds out of order.

## Why this matters

These patterns mirror real production systems where:

*   APIs are unreliable
*   Responses are delayed
*   Users retry actions
*   Consistency is eventual, not immediate
