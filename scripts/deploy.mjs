// Uses an encrypted Foundry keystore. No private key is read by this script.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createPublicClient, http, isAddress, encodeDeployData, formatEther } from 'viem';
const rpc = process.env.RPC_URL || 'https://rpc.testnet.chain.robinhood.com';
const owner = process.env.ADMIN_ADDRESS || '0x21807c26Bbc2D525e00Ae076c69b0EA3A59C2db0';
const router = process.env.ROUTER_ADDRESS;
if (!isAddress(owner) || !router || !isAddress(router)) throw new Error('Set ADMIN_ADDRESS and ROUTER_ADDRESS to valid addresses.');
const client = createPublicClient({ transport: http(rpc) });
const chainId = await client.getChainId();
if (![46630,4663].includes(chainId)) throw new Error('RPC must be Robinhood testnet (46630) or mainnet (4663).');
if (chainId === 4663 && !process.argv.includes('--mainnet')) throw new Error('Mainnet requires --mainnet. Finish review and testnet verification first.');
const routerCode = await client.getCode({ address: router });
if (!routerCode || routerCode === '0x') throw new Error('No router contract at ROUTER_ADDRESS.');
const a = JSON.parse(fs.readFileSync('artifacts/Scratchr.json', 'utf8'));
const data = encodeDeployData({ ...a, args: [owner, router] });
const gas = await client.estimateGas({ account: owner, data });
console.log(`Chain ID: ${chainId}\nOwner: ${owner}\nRouter: ${router}\nEstimated gas: ${gas}\nOwner ETH balance: ${formatEther(await client.getBalance({ address: owner }))}`);
if (!process.argv.includes('--broadcast')) { console.log('Simulation only. Add --broadcast to sign through the scratchr-deployer keystore.'); process.exit(0); }
const result = spawnSync('cast', ['send','--rpc-url',rpc,'--account','scratchr-deployer','--from',owner,'--create',data], { stdio: 'inherit' });
if (result.error) throw new Error('Install Foundry (cast) and import the scratchr-deployer keystore before broadcasting.');
process.exit(result.status ?? 1);
