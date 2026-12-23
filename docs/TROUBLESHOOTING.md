# Troubleshooting and FAQ

This guide covers common wallet, network, account-setup, transaction, and API
problems in the HireSettle frontend. Before retrying a transaction, check whether
it was already submitted and is still pending.

## Common errors

### 1. Freighter is not detected

**Possible causes:** The Freighter browser extension is not installed, is
disabled, or the page cannot reach it. The app also needs wallet permission.

**Try this:**

- Install or enable Freighter in a supported browser, then reload HireSettle.
- Unlock the wallet and approve the connection request when prompted.
- If Freighter was installed or updated while the page was open, reload the
  page. Check the browser's extension settings if the wallet still does not
  appear.

### 2. Connecting or signing is cancelled or rejected

**Possible causes:** The request was dismissed in Freighter, the wallet is
locked, or the request was not approved.

**Try this:** Open Freighter, unlock it, then retry and approve the requested
connection or signature. A rejected signature is not submitted by the app; do
not approve a transaction unless its details are expected.

### 3. Freighter is on the wrong network

**Possible causes:** The wallet's selected network does not match the network
configured into this deployment.

**Try this:** Check the app's network indicator and switch Freighter to the same
network: Testnet for a test deployment or Stellar Public for mainnet. If you
manage the deployment, verify `NEXT_PUBLIC_STELLAR_NETWORK` is exactly
`testnet` or `mainnet`, then rebuild and redeploy. The app embeds this setting
at build time.

### 4. The active wallet account differs from the signed-in account

**Possible causes:** The active Freighter account changed after sign-in, or the
user signed in with a different address.

**Try this:** Switch Freighter back to the address shown in the HireSettle
session, or sign out and authenticate again with the currently selected
account. The app can show an account-mismatch warning when Freighter's active
address differs from the signed-in address; verify the address before approving
any signature.

### 5. Account setup stays in "checking" or Horizon reports an error

**Possible causes:** The Horizon endpoint is unavailable, the configured
endpoint is for the other network, or the browser cannot reach it.

**Try this:** Confirm Freighter and the app use the same network, then retry the
account check. If it persists, check the browser console/network panel and
verify `NEXT_PUBLIC_HORIZON_URL` points to the matching Horizon service:
Testnet uses `https://horizon-testnet.stellar.org`; mainnet uses
`https://horizon.stellar.org`. Deployment changes require a rebuild.

### 6. The account is not funded or cannot pay transaction fees

**Possible causes:** A Stellar account needs XLM for network fees and minimum
balance reserves. A newly created account may not exist on the selected
network yet.

**Try this:** On Testnet, use the app's Friendbot helper to fund the account
with test XLM, then re-check setup. Friendbot is testnet-only. On mainnet, fund
the account with real XLM through your normal wallet or exchange; never expect
Friendbot to work there. Leave enough XLM for fees and any required reserves.

### 7. The USDC trustline is missing

**Possible causes:** The classic Stellar account has no trustline for the
configured USDC issuer, or setup is checking the wrong network/issuer.

**Try this:** On Testnet, use the app's "Add USDC trustline" helper after the
account is funded. On mainnet, add the correct USDC trustline through Freighter
or another trusted wallet flow. Verify the USDC asset code and issuer against
the selected network; the classic issuer is not the same address as the USDC
SAC used in contract calls.

### 8. There is not enough USDC to create an engagement

**Possible causes:** The connected account's USDC balance is too low, it holds
USDC issued by a different issuer, or the trustline is missing. Fees and
reserves are paid separately in XLM.

**Try this:** Check the account's USDC balance and trustline on the same
network as the app. Make sure the USDC asset matches the configured deployment
and that the account has enough USDC for the requested escrow amount. Keep
additional XLM for network fees and reserves.

### 9. A contract transaction fails during simulation

**Possible causes:** Simulation can reject a call before Freighter is asked to
sign. The contract may reject the requested action or its arguments, the
engagement/milestone may not be in the required state, the caller may lack
permission, or the RPC/contract/network configuration may be wrong. An
insufficient-balance message is one possible cause, not the only one.

**Try this:** Read the displayed error and confirm the selected network, wallet
address, contract ID, and USDC configuration. Check that the action is valid
for the engagement's current state and that the caller has the required role.
If you maintain the deployment, check the configured Soroban RPC and deployed
contract on that same network. Retry only after resolving the cause.

### 10. The transaction is rejected on submission or fails on-chain

**Possible causes:** The network can reject a transaction after the user signs
it, for example because the transaction is invalid, stale, or no longer valid
for the current contract state.

**Try this:** Read the transaction error, refresh the engagement to get its
current state, and verify the wallet is still on the app's network. If a
transaction hash is shown, inspect it on an explorer for that network before
trying again. Do not repeatedly submit the same action without checking whether
the first attempt was accepted.

### 11. The transaction is still pending confirmation

**Possible causes:** Submission succeeded, but the Soroban RPC did not report
the final result before the app's confirmation wait timed out (about two
minutes).

**Try this:** Use the transaction hash and explorer link in the progress UI to
check its status. Wait or resume checking if the app offers that option. Do not
submit the same action again while its outcome is unknown; doing so could
duplicate an action that later confirms.

### 12. API requests or proof uploads fail

**Possible causes:** The backend is unavailable, `NEXT_PUBLIC_API_URL` is
incorrect, the browser is blocked by a CORS policy, or the backend's IPFS
pinning provider is not configured.

**Try this:** Check connectivity and retry. For a deployment issue, verify the
API URL includes the correct `/api/v1` path, uses HTTPS in production, and that
the backend allows the frontend's origin. For upload failures, check backend
logs and confirm the pinning provider and secret are configured on the backend,
not exposed as `NEXT_PUBLIC_*` frontend values.

## FAQ

### Can I use Friendbot on mainnet?

No. Friendbot and the one-click trustline helper are testnet-only. Mainnet
accounts need real XLM for fees/reserves and must add the correct USDC trustline
using an appropriate wallet flow.

### Why does changing a Vercel environment variable not affect the live site?

`NEXT_PUBLIC_*` values are included in the frontend bundle at build time. Set
the values in the right Vercel environment and trigger a new build/deployment.

### Does a failed simulation mean I need more USDC?

Not necessarily. Simulation errors can indicate an invalid action, wrong
network or contract, authorization/state issues, or insufficient USDC/XLM.
Use the error message and verify the current engagement state, wallet, network,
and balances before retrying.

### Where should I report an error?

Include the environment (Preview/Testnet or Production/Mainnet), the failing
step (API, simulation, signing, submission, or confirmation), and any
non-sensitive error text or transaction hash. Never post wallet secrets,
private keys, authentication tokens, or signing payloads.
