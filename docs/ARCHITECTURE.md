# Architecture Overview

This frontend is a Next.js UI for HireSettle. It does not choose one data
source for every operation: wallet-authorized Soroban transactions carry
on-chain state changes, while the HireSettle REST API provides the application
database, IPFS integration, timers, notifications, and synchronized chain
activity.

## System flow

```mermaid
flowchart LR
    UI[Next.js frontend]
    FP[Freighter wallet]
    RPC[Soroban RPC]
    SC[Soroban contract]
    API[HireSettle backend REST API]
    DB[(Backend database)]
    IPFS[IPFS pinning service]

    UI -->|Build, simulate, submit| RPC
    UI -->|Request transaction signature| FP
    FP -->|Signed transaction| RPC
    RPC -->|Submit and poll| SC
    RPC -->|Confirmation and read results| UI

    UI -->|Bearer-token REST calls| API
    API --> DB
    API -->|Read / index contract activity| SC
    API -->|Post /engagements/:id/sync| RPC
    API -->|Proof uploads| IPFS

    SC -->|Engagement and milestone state| API
    DB -->|Engagements, milestones, timers, events, notifications| API
    API -->|JSON responses| UI
```

## Operation boundaries

### On-chain via Freighter

State-changing contract calls are built in
[`src/lib/stellar/contract.ts`](../src/lib/stellar/contract.ts), signed by
Freighter, submitted to the configured Stellar RPC endpoint, and polled until
the transaction succeeds or fails.

The write operations include:

- Creating an engagement
- Unlocking a retention milestone
- Submitting proof
- Confirming a milestone
- Raising a dispute
- Resolving a dispute
- Requesting a replacement
- Canceling an engagement

Each write follows the same transaction path:

1. Build the transaction and call.
2. Simulate it through Soroban RPC.
3. Ask Freighter to sign the assembled transaction.
4. Submit the signed transaction.
5. Poll the transaction status for confirmation.

The UI reports these stages through `TxStepId` and `TxProgressModal`.
Transactions that do not confirm within the confirmation timeout remain
resumeable: their hash is retained and `waitForConfirmation` can be called again
instead of submitting the transaction twice.

The frontend also performs direct read simulations for the escrow balance and
whether a retention milestone is unlockable. These calls do not require
Freighter signatures.

### REST API

[`src/lib/api/services.ts`](../src/lib/api/services.ts) defines typed REST
operations and uses the shared Axios client in
[`src/lib/api/client.ts`](../src/lib/api/client.ts). The client reads the
`hiresettle_token` cookie and sends it as a bearer token. REST data covers:

- Sign-In With Stellar nonce and login
- Engagement and milestone records
- User profiles and notification preferences
- Notifications
- Retention timers
- Dispute reasons and dispute-resolution rationales
- Proof file metadata
- Proof uploads pinned to IPFS
- Indexed chain events

REST calls do not replace wallet signatures for contract state changes. Some
off-chain fields, such as a dispute reason or proof metadata, are stored only
after the corresponding on-chain transaction has been confirmed.

## Transaction and synchronization flow

After a transaction is confirmed, the frontend performs a step appropriate to
the action:

1. For engagement creation, the frontend first calls
   `createEngagement()` through Freighter and waits for the transaction hash.
   It then posts the engagement details and transaction hash to
   `POST /engagements` so the backend can index and serve the engagement.
2. For milestone actions, the frontend completes the Freighter transaction,
   stores any accompanying off-chain text or file metadata with a REST call,
   and invalidates React Query engagement/timer queries to refresh UI state.
3. A user can explicitly request `POST /engagements/:id/sync`. The backend
   re-reads/reconciles on-chain contract state and updates its application
   database. The frontend then invalidates the engagement and timer queries.
4. The UI reads engagement, milestone, timer, notification, and event data
   back through the REST API.

The manual sync endpoint is important because blockchain confirmation is not
the same as completion of backend indexing. Contract state is authoritative for
balances and milestone statuses; the backend database is the indexed,
application-friendly view used by normal list/detail pages. If they diverge
temporarily, `sync` reconciles the backend view from the contract.

## State sources

| Data | State source | Access path |
| --- | --- | --- |
| Engagement and milestone status | Soroban contract, reconciled into backend database | Writes through Freighter/RPC; normal reads through REST |
| Escrow balance | Soroban contract | Direct RPC read simulation |
| Milestone unlockability | Soroban contract | Direct RPC read simulation |
| Engagement and milestone UI records | Backend database | REST API and React Query |
| Retention countdown/timer | Backend-derived from contract/ledger state | `GET /engagements/:id/milestones/:index/timer` |
| Notifications | Backend database | REST API with polling |
| Chain event feed | Backend index of contract events | REST API |
| Proof metadata and written reasons | Backend database, with the contract transaction as the action | REST API |
| Proof file contents | IPFS pinning service | Uploaded through the backend |
| Login/session identity | Stellar wallet plus backend challenge/JWT | Freighter nonce signature, then REST auth |

## Environment split

The browser uses:

- `NEXT_PUBLIC_STELLAR_RPC_URL` for contract reads and transactions
- `NEXT_PUBLIC_CONTRACT_ID` to select the Soroban contract
- `NEXT_PUBLIC_STELLAR_NETWORK` and the network passphrase for Freighter
- `NEXT_PUBLIC_API_URL` for the backend REST API

IPFS pinning credentials remain server-side. The frontend sends proof files to
the backend upload endpoint rather than contacting the pinning provider directly.
