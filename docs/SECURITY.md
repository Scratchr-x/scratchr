# Security and verification boundaries

## Implemented

- OpenZeppelin ERC721Enumerable, Ownable2Step and ReentrancyGuard. Ownership renunciation is disabled so funding and recovery administration cannot be accidentally orphaned.
- Prize counts and price are immutable. Integer-wei accounting. Creation rejects an economically uncovered net distribution, duplicate prize tiers, invalid geometry and initial funding below 50%.
- Purchase pays exactly ticket price plus the oracle fee. The authenticated callback removes one outcome and mints to the original buyer. No user callback during allocation, so a contract buyer cannot reject a losing outcome.
- One pending purchase per series. No redraw/cancellation path. Oracle failures must retry the SAME outcome. Archive waits for pending fulfillment.
- Current NFT owner alone reveals/claims. Transfer moves claim rights. Claim state remains on the NFT, with bounded atomic batches and duplicate protection.
- Separate reserve per series. Admin cannot withdraw fees below the maximum outstanding prize commitment. Underfunded claims revert without marking the NFT claimed.
- Archive retains sold NFT obligations; removes obligations for unsold inventory. Recover excess only above remaining sold NFT liabilities. No-sale cancellation returns funding and preserves historical records.
- Testnet purchases require an owner-granted player invitation. Revocation does not affect reveal, transfer or claim. Mainnet chain ID 4663 has public purchase admission.
- Frontend owner tab is convenience only. The contract enforces authorization even if a user bypasses the UI.
- No keys in the Next.js application. Deployment uses an external encrypted Foundry keystore.

## Explicit limitations

- 50% backing is not solvency. Sales can replenish reserves, but early claims may wait. No fairness or security mechanism can guarantee a 100% payout with only 50% funds. For mainnet prefer full funding or change the product explicitly.
- After oracle fulfillment, outcomes are PUBLIC. Unscratched NFTs can be inspected before a transfer. This is not a blind secondary-market product.
- Random selection uses `word % remaining`, whose tiny modulo bias is bounded by remaining/2^256 (remaining <=100,000). It is not exactly unbiased in the mathematical sense. A future specialized audit can assess rejection sampling against callback and timing complexity.
- OpenVRF's oracle owner/relayer can affect availability and admission. Proof-based results cannot be replaced through the game callback, but the oracle's deployed code and timing assumptions must be verified independently.
- One-pending-draw admission serializes purchases per series. Suitable for the first closed test; scaling needs audited queue ordering. A stalled relayer pauses that series.
- Direct RPC reads are not an indexer. This implementation caps inventories at 1,000 reads. Large series metadata must remain publicly available; wallet users pay gas.
- New series use per-token metadata URL templates; legacy static metadata remains supported. The UI and media endpoints derive result/claim status from contract storage.
- The contract is not upgradeable. Correct a deployment bug by deploying a new contract; retain the old UI/address for existing claims. Never change addresses to conceal liabilities.
- No age, jurisdiction or compliance gate is implemented. Real-money launch needs product-specific eligibility/legal decisions.
- Local browser tests and simulated EVM tests do not constitute an independent audit, live oracle proof verification or real-wallet testnet verification.

## Operator evidence checklist

Record chain ID, contract and router address, source/bytecode verification, deployment block, router permissions, relayer version/configuration, purchase receipt, fulfillment proof verification, NFT transfer receipt, reveal receipt and individual/batch claim receipts. Simulate missing relayer, insufficient funding and fee withdrawal rejection. Keep keys and decrypted keystores out of the evidence.

## Dependency audit

The registry audit found vulnerabilities in local test/compiler tooling (Ganache bundled dependencies and solc/tmp). Those tools are devDependencies and are not imported into the Next.js runtime. No reported finding was in the app runtime dependency paths in this audit. Do not expose the local Ganache test tooling to a network or use its test accounts for real funds. Treat compiler/tool updates as a separate tested change rather than applying a blind `npm audit fix --force`.

- The owner may replace shared artwork, background and metadata URLs after sales, including archived series. Only presentation is mutable; financial terms, scratch geometry, allocated prizes and claim state are unaffected. Cancelled series reject artwork changes. NFT holders must treat external metadata as mutable presentation, not prize authority. HTTPS prefix and 2,048-byte URL limits are enforced on-chain; image availability and aspect ratio are enforced by the editor, not by Solidity. ERC-4906 refresh covers the full minted token range to avoid a token loop.

- NFT media is off-chain presentation, not authority for prize allocation or ownership. The HTML player is read-only and never connects a wallet or submits transactions. Its reveal does not persist to the contract or demo inventory. Results remain publicly inspectable after allocation.
- Media endpoints accept only the configured network and configured/explicitly allowlisted contracts. Reads use a single block number and ownerOf rejects nonexistent tokens. RPC/media failures return errors, never simulated results. External image fetches require exact configured hosts, HTTPS, no credentials or redirects, a timeout and a 2 MB streamed limit. Local assets are resolved beneath public (including symlink resolution). XML/HTML text is escaped; the player uses a fixed CSP-hashed script and a sandbox. Hosting operators must not allowlist internal hosts and must preserve historical media routes/assets.
- The latest NFT media and tokenURI changes have not been compiled, tested, audited or browser-verified; verification is deferred at the user's request. Existing verification records predate these changes.
