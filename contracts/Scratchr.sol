// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721Enumerable} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

interface IOpenVRF {
    function requestFee() external view returns (uint256);
    function requestRandomness(uint32 callbackGasLimit) external payable returns (uint256);
}

/// @notice Finite prize inventory with isolated ETH reserves. Outcomes are public after allocation.
contract Scratchr is ERC721Enumerable, Ownable2Step, ReentrancyGuard {
    using Strings for uint256;
    struct Series {
        string name;
        string artwork;
        string background;
        string lightBackground;
        string metadataURI;
        string color;
        uint256 supply;
        uint256 sold;
        uint256 price;
        uint256 reserve;
        uint256 liability;
        uint256 earnedFees;
        uint256 pendingRequest;
        uint16 feeBps;
        uint16 x;
        uint16 y;
        uint16 width;
        uint16 height;
        bool archived;
        bool cancelled;
    }
    struct Tier { uint256 amount; uint256 remaining; uint256 total; }
    struct Ticket { uint256 seriesId; uint256 prize; uint256 seed; bool revealed; bool claimed; }
    struct Purchase { uint256 seriesId; address buyer; bool pending; }
    struct SeriesInput {
        string name; string artwork; string background; string lightBackground; string metadataURI; string color;
        uint256 supply; uint256 price; uint16 feeBps;
        uint16 x; uint16 y; uint16 width; uint16 height;
    }
    IOpenVRF public immutable router;
    bool public immutable inviteOnly;
    mapping(address => bool) public allowedPlayers;
    uint256 public seriesCount;
    uint256 public nextTokenId = 1;
    mapping(uint256 => Series) private _series;
    mapping(uint256 => Tier[]) private _tiers;
    mapping(uint256 => Ticket) public tickets;
    mapping(uint256 => Purchase) public purchases;
    event SeriesCreated(uint256 indexed seriesId);
    event SeriesArtworkUpdated(uint256 indexed seriesId, string artwork, string background, string metadataURI);
    event MetadataUpdate(uint256 _tokenId);
    event BatchMetadataUpdate(uint256 _fromTokenId, uint256 _toTokenId);
    event PurchaseRequested(uint256 indexed requestId, uint256 indexed seriesId, address indexed buyer);
    event TicketAllocated(uint256 indexed tokenId, uint256 indexed seriesId, address indexed buyer);
    event Revealed(uint256 indexed tokenId, uint256 prize);
    event Claimed(uint256 indexed tokenId, address indexed owner, uint256 amount);
    event Funded(uint256 indexed seriesId, uint256 amount);
    event Archived(uint256 indexed seriesId);
    event Cancelled(uint256 indexed seriesId);
    event FeesWithdrawn(uint256 indexed seriesId, uint256 amount);

    constructor(address initialOwner, address randomnessRouter)
        ERC721("Scratchr", "SCRATCHR") Ownable(initialOwner)
    {
        require(randomnessRouter.code.length > 0, "Invalid router");
        router = IOpenVRF(randomnessRouter);
        inviteOnly = block.chainid != 4663;
    }
    function setPlayerAccess(address player, bool allowed) external onlyOwner {
        require(player != address(0), "Invalid player"); allowedPlayers[player] = allowed;
    }
    function renounceOwnership() public override onlyOwner { revert("Use two-step transfer"); }
    function getSeries(uint256 id) external view returns (Series memory) { _existing(id); return _series[id]; }
    function getTiers(uint256 id) external view returns (Tier[] memory) { _existing(id); return _tiers[id]; }
    function _existing(uint256 id) private view { require(id > 0 && id <= seriesCount, "Unknown series"); }

    function createSeries(SeriesInput calldata input, uint256[] calldata amounts, uint256[] calldata counts)
        external payable onlyOwner nonReentrant returns (uint256 id)
    {
        require(bytes(input.name).length > 0 && bytes(input.name).length <= 80, "Invalid name");
        require(bytes(input.lightBackground).length == 0 || _validAssetURL(input.lightBackground), "Invalid light background URL");
        require(bytes(input.metadataURI).length <= 2048, "Metadata URL too long");
        require(input.supply > 0 && input.supply <= 100000 && input.price > 0, "Invalid supply or price");
        require(input.feeBps <= 5000, "Fee exceeds 50 percent");
        require(input.width >= 3000 && input.height >= 1500 && uint256(input.x) + input.width <= 10000 && uint256(input.y) + input.height <= 10000, "Invalid scratch area");
        require(amounts.length > 0 && amounts.length <= 16 && amounts.length == counts.length, "Invalid tiers");
        uint256 winning; uint256 totalPrize;
        for (uint256 i; i < amounts.length; ++i) {
            require(amounts[i] > 0 && counts[i] > 0, "Empty tier");
            for (uint256 j; j < i; ++j) require(amounts[j] != amounts[i], "Duplicate prize");
            winning += counts[i]; totalPrize += amounts[i] * counts[i];
        }
        require(winning <= input.supply, "Too many winners");
        require(input.price * input.supply * (10000 - input.feeBps) / 10000 >= totalPrize, "Net sales do not cover prizes");
        require(msg.value >= (totalPrize + 1) / 2, "Fund at least 50 percent");
        id = ++seriesCount;
        Series storage s = _series[id];
        s.name = input.name; s.artwork = input.artwork; s.background = input.background; s.lightBackground = input.lightBackground;
        s.metadataURI = input.metadataURI; s.color = input.color;
        s.supply = input.supply; s.price = input.price; s.feeBps = input.feeBps;
        s.reserve = msg.value; s.liability = totalPrize;
        s.x = input.x; s.y = input.y; s.width = input.width; s.height = input.height;
        for (uint256 i; i < amounts.length; ++i) _tiers[id].push(Tier(amounts[i], counts[i], counts[i]));
        _tiers[id].push(Tier(0, input.supply - winning, input.supply - winning));
        emit SeriesCreated(id);
    }
    function updateSeriesArtwork(uint256 id, string calldata artwork, string calldata background, string calldata metadataURI, string calldata lightBackground) external onlyOwner {
        _existing(id);
        Series storage s = _series[id];
        require(!s.cancelled, "Cancelled");
        require(_validAssetURL(artwork) && _validAssetURL(background) && _validAssetURL(metadataURI), "Use HTTPS asset URLs up to 2048 bytes");
        require(bytes(lightBackground).length == 0 || _validAssetURL(lightBackground), "Invalid light background URL");
        s.lightBackground = lightBackground;
        s.artwork = artwork; s.background = background; s.metadataURI = metadataURI;
        emit SeriesArtworkUpdated(id, artwork, background, metadataURI);
        // Refresh the collection without an unbounded loop over tokens of this series.
        if (nextTokenId > 1) emit BatchMetadataUpdate(1, nextTokenId - 1);
    }
    function _validAssetURL(string calldata value) private pure returns (bool) {
        bytes memory url = bytes(value);
        return url.length > 8 && url.length <= 2048 && bytes8(url) == bytes8("https://");
    }
    function supportsInterface(bytes4 interfaceId) public view override returns (bool) {
        return interfaceId == 0x49064906 || super.supportsInterface(interfaceId);
    }
    function buy(uint256 id) external payable nonReentrant returns (uint256 requestId) {
        require(!inviteOnly || msg.sender == owner() || allowedPlayers[msg.sender], "Testnet invitation required");
        _existing(id); Series storage s = _series[id];
        require(!s.archived && !s.cancelled && s.sold < s.supply, "Series unavailable");
        // shortcut: one pending purchase per series prevents delivery-order selection, upgrade with audited FIFO batching.
        require(s.pendingRequest == 0, "Another draw is pending");
        uint256 fee = router.requestFee();
        require(msg.value == s.price + fee, "Incorrect price plus oracle fee");
        s.reserve += s.price; s.earnedFees += s.price * s.feeBps / 10000;
        requestId = router.requestRandomness{value: fee}(650000);
        require(requestId != 0 && !purchases[requestId].pending, "Invalid request");
        s.pendingRequest = requestId;
        purchases[requestId] = Purchase(id, msg.sender, true);
        emit PurchaseRequested(requestId, id, msg.sender);
    }
    function rawFulfillRandomness(uint256 requestId, uint256 word) external nonReentrant {
        require(msg.sender == address(router), "Only randomness router");
        Purchase storage p = purchases[requestId];
        require(p.pending, "Unknown or completed request");
        Series storage s = _series[p.seriesId];
        uint256 pick = word % (s.supply - s.sold);
        uint256 prize;
        Tier[] storage tiers = _tiers[p.seriesId];
        for (uint256 i; i < tiers.length; ++i) {
            if (pick < tiers[i].remaining) { prize = tiers[i].amount; --tiers[i].remaining; break; }
            pick -= tiers[i].remaining;
        }
        p.pending = false; s.pendingRequest = 0; ++s.sold;
        if (s.sold == s.supply) { s.archived = true; emit Archived(p.seriesId); }
        uint256 tokenId = nextTokenId++;
        tickets[tokenId] = Ticket(p.seriesId, prize, word, false, false);
        // Mint without invoking receiver code so recipients cannot reject losing outcomes.
        _mint(p.buyer, tokenId);
        emit TicketAllocated(tokenId, p.seriesId, p.buyer);
    }
    function reveal(uint256 tokenId) external {
        require(ownerOf(tokenId) == msg.sender, "Only ticket owner");
        require(!tickets[tokenId].revealed, "Already revealed");
        tickets[tokenId].revealed = true;
        emit Revealed(tokenId, tickets[tokenId].prize);
        emit MetadataUpdate(tokenId);
    }
    function claim(uint256[] calldata tokenIds) external nonReentrant {
        require(tokenIds.length > 0 && tokenIds.length <= 50, "Claim 1 to 50 tickets");
        uint256 total;
        for (uint256 i; i < tokenIds.length; ++i) {
            uint256 id = tokenIds[i];
            require(ownerOf(id) == msg.sender, "Only ticket owner");
            Ticket storage t = tickets[id];
            require(t.revealed && !t.claimed && t.prize > 0, "Not claimable");
            Series storage s = _series[t.seriesId];
            require(s.reserve >= t.prize, "Prize funding pending");
            t.claimed = true; s.reserve -= t.prize; s.liability -= t.prize;
            total += t.prize; emit Claimed(id, msg.sender, t.prize);
            emit MetadataUpdate(id);
        }
        (bool ok,) = payable(msg.sender).call{value: total}(""); require(ok, "ETH transfer failed");
    }
    function fund(uint256 id) external payable {
        _existing(id); require(!_series[id].cancelled && msg.value > 0, "Invalid funding");
        _series[id].reserve += msg.value; emit Funded(id, msg.value);
    }
    function archive(uint256 id) external onlyOwner {
        _existing(id); Series storage s = _series[id]; require(!s.cancelled, "Cancelled");
        require(s.pendingRequest == 0, "Wait for pending draw");
        require(!s.archived, "Already archived");
        // Unsold outcomes cannot be drawn once archived; sold NFTs retain their liabilities.
        for (uint256 i; i < _tiers[id].length; ++i) s.liability -= _tiers[id][i].amount * _tiers[id][i].remaining;
        s.archived = true; emit Archived(id);
    }
    function cancelUnstarted(uint256 id) external onlyOwner nonReentrant {
        _existing(id); Series storage s = _series[id];
        require(s.sold == 0 && s.pendingRequest == 0 && !s.cancelled, "Only unstarted series");
        s.cancelled = true; s.archived = true; s.liability = 0;
        uint256 amount = s.reserve; s.reserve = 0;
        (bool ok,) = payable(owner()).call{value: amount}(""); require(ok, "Refund failed");
        emit Cancelled(id);
    }
    function withdrawFees(uint256 id, uint256 amount) external onlyOwner nonReentrant {
        _existing(id); Series storage s = _series[id];
        require(amount > 0 && amount <= s.earnedFees && s.reserve >= s.liability + amount, "Fees locked by prize reserve");
        s.earnedFees -= amount; s.reserve -= amount;
        (bool ok,) = payable(owner()).call{value: amount}(""); require(ok, "Withdrawal failed");
        emit FeesWithdrawn(id, amount);
    }
    function withdrawReserveSurplus(uint256 id) external onlyOwner nonReentrant {
        _existing(id); Series storage s = _series[id];
        require(s.archived && s.pendingRequest == 0 && !s.cancelled, "Archive first");
        require(s.reserve > s.liability, "No excess reserve");
        uint256 amount = s.reserve - s.liability;
        s.reserve -= amount;
        s.earnedFees = amount >= s.earnedFees ? 0 : s.earnedFees - amount;
        (bool ok,) = payable(owner()).call{value: amount}(""); require(ok, "Withdrawal failed");
        emit FeesWithdrawn(id, amount);
    }
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        string memory uri = _series[tickets[tokenId].seriesId].metadataURI;
        bytes memory source = bytes(uri);
        bytes memory suffix = bytes("{id}.json");
        // Preserve legacy static JSON URLs; only templates opt into per-token metadata.
        if (source.length < suffix.length) return uri;
        uint256 prefixLength = source.length - suffix.length;
        for (uint256 i; i < suffix.length; ++i) if (source[prefixLength + i] != suffix[i]) return uri;
        bytes memory prefix = new bytes(prefixLength);
        for (uint256 i; i < prefixLength; ++i) prefix[i] = source[i];
        return string.concat(string(prefix), tokenId.toString(), ".json");
    }
}
