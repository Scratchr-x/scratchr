# Scratchr product decisions

Confirmed 2026-10-12 by the owner.

- Next.js, English UI, ETH purchases and net ETH prizes.
- Robinhood Chain testnet first, Robinhood Chain mainnet later. Separate deployments and inventories; test NFTs do not migrate automatically.
- Owner starts as 0x21807c26Bbc2D525e00Ae076c69b0EA3A59C2db0. Ownership changes through a two-step transfer, never an environment-variable-only authorization change.
- Fees are a percentage of ticket sales, not prizes. Prize amounts shown on cards are paid in full.
- Initial funding can be 50% of aggregate prizes. This is undercollateralized; early winners may have to wait for a top-up. Sales replenish the reserve. Earned fees cannot be withdrawn while maximum remaining prize obligations exceed the reserve.
- Finite series with immutable financial rules: exact winning counts and loss count. Oracle-backed selection without replacement. One pending purchase per series prevents oracle delivery order from affecting selection. A pending request cannot be cancelled or redrawn.
- Each purchase requests randomness, then mints an ERC721 NFT with the assigned outcome. Outcomes are PUBLIC on-chain after fulfillment. Scratching is visual disclosure, not cryptographic secrecy. Never promise that an unscratch card's result cannot be inspected.
- Eight amounts, exactly one triple on winning cards, no triples on losing cards. Values on nonwinning cells are decorative decoys and clearly explained in Help.
- NFT transfers carry remaining claim rights. Reveal state and claim state stay with the token. The current owner may claim once, individually or in a bounded batch.
- Sold-out sets archive automatically. Archived sets retain all sold NFT and claim rights.
- Local drafts can be deleted. On-chain zero-sale sets can be cancelled with funding returned. Sold sets can only archive; blockchain history is permanent.
- Artwork is shared per series, 9:16. Background artwork is separate. Scratch geometry is stored per series. Use permanent HTTPS/IPFS gateway asset URLs for real series, not local blob/data URLs.
- Test demo mode is explicitly local and uses no wallet transactions. No demo access grants on-chain owner permissions.
- Independent contract/oracle security review and end-to-end testnet verification are required before real-money launch.

- Testnet purchase admission is owner-managed through allowedPlayers. Mainnet chain ID 4663 has public admission. Revocation never blocks existing NFT claims.
- On archive, unsold prize commitments are released. Excess reserve can be recovered while sold NFT obligations remain fully reserved.

- UI refinement: default to dark regardless of system preference; remember an explicit light-mode choice. Card text/amounts cannot be selected. Pearl foil sheds decorative flakes (disabled for reduced motion), uses an 80px brush on the 640px canvas, and completes at 80% total erased coverage. Auto scratch stays visible and becomes disabled after completion.

- Deck selector uses a styled accessible dropdown. Its header and buy button share the selected deck color, with readable foreground contrast. Current win chance equals remaining positive-prize outcomes divided by remaining cards; it includes prizes smaller than the sale price and is unavailable for closed decks or incomplete remaining-count data.

- Clicking a connected wallet opens its account panel rather than disconnecting immediately. The panel shows the shortened address, copy action, actual native ETH balance on the configured Robinhood network, a clearly marked Activity / Soon placeholder and a separate Disconnect action. Demo rewards remain distinct from real network balances. Network configuration remains deployment-specific.

- A secondary button below the purchase button reads Connect wallet before connection and View my cards after connection, opening the existing wallet flow or card inventory respectively. My cards remains in the header.

- Odds & Payouts opens from inside the main prize panel. It separates original distribution from remaining prize quotas, includes a deck summary, and distinguishes planned sellout payout from current funding. All monetary totals use integer wei.

- Demo purchase uses Buy demo card with a 1–10 quantity selector capped by remaining supply. Outcomes are drawn sequentially without replacement and persisted together. A single card opens for scratching; multiple cards open My cards. Live-chain purchases remain one card per oracle request.

- Local drafts remain fully editable. An Administration bar is visible only to the connected owner wallet, with separate Create series and Manage series views. Demo management also requires the demo owner wallet; public demo creation grants no management permissions. Pending owners retain the invitation acceptance flow.
- The owner can update shared card artwork, theme background and metadata JSON URLs for any noncancelled series, including active, sold-out and archived series. Updates affect existing NFTs; prices, quotas, treasury share, scratch geometry, outcomes and claim rights stay fixed. Live updates require HTTPS image URLs and an automatic metadata URL template up to 2,048 bytes. Card imagery must keep the 9:16 format and original scratch placement.
- SeriesArtworkUpdated records new URLs. ERC-4906 metadata refresh events cover all minted tokens so indexers can refresh without an unbounded token loop; unrelated series may also be refreshed. Marketplace caching can delay image updates. Metadata is admin-mutable and never the source of prize accounting.
- Artwork updates require the new contract deployment; old deployments cannot gain this function through a frontend update.

- Hero fan cards share the selected series artwork and color. Depth comes from shadows and subtle mouse-driven tilt/lift, disabled when reduced motion is requested; touch scrolling remains native.

- Artwork forms keep hosted image URLs and local file previews as separate usage options. File selection does not upload or write to public; the operator manually publishes files from public/decks and enters their absolute HTTPS URLs. No managed upload/storage provider is required. Card images must be exactly 1080×1920 px; theme backgrounds exactly 2560×1440 px. Both local previews and URLs submitted for saving enforce dimensions. Local files accept PNG/JPEG/WebP up to 2 MB. Existing unchanged art is not automatically resized or migrated.

- Custom card artwork is a background layer. Logo, series text, prize summary and footer labels remain visible with a contrast scrim. Per-token NFT endpoints compose these overlays into a static SVG and provide an interactive HTML version, using the same allocated amounts and token ID.

- NFT metadata defaults to an automatic `{id}.json` URL template namespaced by network and contract address. The contract substitutes the token ID, preserving legacy static JSON URLs. Metadata references a composed static SVG in image, a standalone scratchable HTML page in animation_url and a token-specific Scratchr link. Reveal and claim emit ERC-4906 events.
- NFT media routes are read-only and use a consistent block snapshot. Same-origin artwork is read from public; external artwork requires an explicit server host allowlist. Output embeds logo, font and raster artwork. HTML scratching changes only local display; on-chain reveal/claim remains in Scratchr. Media availability requires a running Node.js site and preserved assets.
- Demo HTML previews run locally in a separate tab and are never published as live NFT metadata. HTML media does not assume a marketplace's support for Robinhood Chain.

- Series support an optional lightBackground URL (2560×1440, 16:9), separate from the dark background. Empty light artwork falls back to dark. Both creation and artwork updates store it on-chain; this ABI change requires a new contract deployment. Local file selection remains preview-only.

- Multichain, confirmed 2026-12-01 by the owner. Each deck belongs to one network: Robinhood Chain decks use ETH, Solana decks use SOL. The header network follows the selected deck, and the network panel lists only networks that have a deck. Each network keeps its own wallet connection: an EIP-1193 wallet for Robinhood Chain and an injected Solana wallet such as Phantom for Solana. The Solana wallet panel shows the real Solana Devnet balance, read-only.
- Solana decks are demo-only. No Solana program exists, so no SOL is spent, held or paid and the site never sends a Solana transaction. A Solana deck must stay labelled as simulated and must not appear in a contract-configured deployment until a reviewed Solana program and randomness source exist.
- Sherwood Sanctuary is the first Solana demo deck: 12,000 cards at 0.07 SOL; prizes 7 SOL ×12, 1.4 SOL ×64, 0.70 SOL ×244, 0.35 SOL ×814 (1,134 winners, 629.30 SOL pool, 74.92% payout).
- Rewards are totalled per currency and never summed across networks. Amounts stay integer fixed-point values; SOL entry is limited to 9 decimals.
- Bundled deck artwork uses site-relative URLs. The site is hosted at scratchr.io (cPanel Node.js app); the earlier Vercel preview is retired.
