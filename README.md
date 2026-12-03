# Scratchr

Next.js NFT scratch cards for Robinhood Chain. English product UI and Turkish operator documentation.

```bash
npm ci
npm run dev
```

Open http://127.0.0.1:3000. With no contract address configured this is an explicitly labelled browser-local demo: no ETH is spent or paid. Demo studio is a preview and grants no blockchain permission.

```bash
npm run typecheck
npm test
npm run build
```

- [Blockchain setup and mainnet tutorial](docs/BLOCKCHAIN-TUTORIAL-TR.md)
- [Product rules](docs/PRODUCT.md)
- [Security and verification boundaries](docs/SECURITY.md)
- [Design context](.impeccable.md)

Production dependencies are locked in package-lock.json. Ganache and MockRouter are local test tooling only. Do not use the mock oracle for public prizes.

The Solidity contract enforces owner authorization, finite prize quotas, NFT ownership, one-time claims, isolated reserves, fee withdrawal restrictions and two-step admin transfer. Browser scratching measures erased pixels and requires sufficient coverage in every number cell. Its progress and foil are visual, not financial authorization.

Live mode uses an injected EIP-1193 wallet such as MetaMask. It requests network addition/switching and simulates transactions before signing. It reads series and owned NFTs directly from the contract, with an 8-second refresh. The small initial implementation caps direct reads at 1,000 series/cards; add a paginated indexer if needed.

A series has shared 9:16 artwork, background and metadata JSON. Use permanent public HTTPS URLs (including IPFS gateways). Uploaded images in the studio are previews; they do not silently become hosted assets. No proprietary image-storage subscription is needed.

Testnet and mainnet use separate deployments. Existing NFTs, reserves and pending requests stay on their original network. Configuration must include the actual deployed contract and a functioning OpenVRF router/relayer.

Verification evidence and limits: [docs/VERIFICATION.md](docs/VERIFICATION.md). Reference previews are under docs/previews.

NFT metadata and interactive HTML media setup: [Türkçe rehber](docs/NFT-MEDIA-TR.md). Requires a Node.js deployment; no Blob service is used.

## License

Copyright (c) 2026 Scratchr. All rights reserved. This repository is public for viewing and evaluation only; see [LICENSE](LICENSE).
