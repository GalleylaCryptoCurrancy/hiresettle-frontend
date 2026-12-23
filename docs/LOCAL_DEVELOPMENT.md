# Local Development with Freighter and Testnet

This guide starts the frontend and backend for local development using
Stellar testnet. Testnet XLM and testnet USDC have no real monetary value.

## 1. Install and configure Freighter

1. Install the Freighter browser extension from
   [freighter.app](https://www.freighter.app/).
2. Create a new wallet or import an account that you use only for development.
   Keep its recovery phrase in a secure location and never commit it to the
   repository.
3. Open Freighter, select its network menu, and switch to **Testnet**.
4. Keep Freighter and the app on the same network. The frontend compares
   the wallet network with `NEXT_PUBLIC_STELLAR_NETWORK`; a mismatch prevents
   contract transactions.
5. Copy the public Stellar address for the active Freighter account.

## 2. Fund the account with Friendbot

A Stellar account must exist on the ledger before it can pay fees or hold a
trustline.

The app's onboarding checklist can fund the active account:

1. Start the frontend and open its onboarding flow or account setup page.
2. Select **Fund with Friendbot**.
3. Approve the helper request.

The helper calls:

```text
https://friendbot.stellar.org/?addr=<your-testnet-address>
```

Friendbot usually creates the account with test XLM. You can also open that URL
directly in a browser. If the account is already funded, the helper treats that
as success.

Use Horizon testnet to verify the account exists:

```text
https://horizon-testnet.stellar.org/accounts/<your-testnet-address>
```

## 3. Add the testnet USDC trustline

HireSettle expects a classic Stellar asset trustline for testnet USDC before an
account can receive or hold it. The configured testnet asset is:

- Code: `USDC`
- Issuer: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`

The recommended local setup is the app's **Add USDC trustline** button. It
builds a `changeTrust` transaction and asks Freighter to sign and submit it.
The button is enabled after Friendbot has funded the account.

If a one-click helper is unavailable, add the asset manually in Freighter:

1. Open Freighter's asset management screen.
2. Add an asset named `USDC`.
3. Enter the issuer above.
4. Review and approve the Change Trust transaction.

The trustline can take a few seconds to appear in Horizon. The onboarding status
checks Horizon and refreshes after the transaction is added.

Do not use a mainnet USDC address or issuer while
`NEXT_PUBLIC_STELLAR_NETWORK=testnet`.

## 4. Configure the backend

The backend is a separate NestJS repository. From its checkout, follow that
repository's setup instructions and start its REST API and database:

```bash
cd ../hiresettle-backend
npm install
npm run start:dev
```

The exact database and NestJS commands may depend on the backend's own README
and environment template. By default this frontend expects the API at:

```text
http://localhost:3000/api/v1
```

Verify that the backend is available before starting the frontend:

```bash
curl http://localhost:3000/api/v1
```

A 404 response can still mean the server is reachable; use the backend README
for a known health endpoint or auth endpoint. If the API runs on another host
or port, set `NEXT_PUBLIC_API_URL` in the frontend `.env.local`.

## 5. Configure `.env.local`

In the frontend repository:

```bash
cp .env.example .env.local
npm install
```

Set at least these values for local testnet development:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
NEXT_PUBLIC_STELLAR_NETWORK=testnet
NEXT_PUBLIC_CONTRACT_ID=<deployed-hireSettle-soroban-contract-id>
NEXT_PUBLIC_USDC_ADDRESS=CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA
NEXT_PUBLIC_USDC_ISSUER=GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5
NEXT_PUBLIC_STELLAR_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_HORIZON_URL=https://horizon-testnet.stellar.org
NEXT_PUBLIC_FRIENDBOT_URL=https://friendbot.stellar.org
NEXT_PUBLIC_LEDGERS_PER_DAY=17280
NEXT_PUBLIC_IPFS_GATEWAY=https://ipfs.io
```

`NEXT_PUBLIC_CONTRACT_ID` must identify a contract deployed on testnet.
`NEXT_PUBLIC_USDC_ADDRESS` is the Stellar Asset Contract address for testnet
USDC; `NEXT_PUBLIC_USDC_ISSUER` is the classic asset issuer used by the
trustline helper.

Restart `npm run dev` after changing `.env.local`. Next.js reads these
`NEXT_PUBLIC_*` values at build/startup time.

IPFS pinning credentials belong to the backend or server environment. Keep
`IPFS_PINNING_KEY` secret and do not expose it through a `NEXT_PUBLIC_*`
variable.

## 6. Start and verify the frontend

With the backend running and `.env.local` configured:

```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

Before creating an engagement:

- Freighter is installed and unlocked.
- Freighter is on Testnet.
- The active account is funded with test XLM.
- The account has the testnet USDC trustline.
- The frontend contract ID and USDC address match the testnet deployment.
- The backend URL in `.env.local` is reachable.

The onboarding checklist shows account funding and trustline status. Contract
actions continue to require a Freighter signature, and the app reports
simulation, signing, submission, and confirmation in the transaction modal.

## Troubleshooting

### Wallet network mismatch

Switch Freighter to Testnet and reload the app. Confirm
`NEXT_PUBLIC_STELLAR_NETWORK=testnet`.

### Account is not funded

Use the onboarding **Fund with Friendbot** button or request funding directly
from Friendbot. If the account shows a testnet 404 in Horizon, wait briefly and
retry; Friendbot account creation must complete before it can hold a trustline.

### Trustline is missing

Fund the account first, then use **Add USDC trustline**. Freighter must use
Testnet and the issuer must match
`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`.
