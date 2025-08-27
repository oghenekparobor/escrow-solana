# Solana Escrow dApp

## Overview

A secure, decentralized escrow service built on Solana that enables trustless peer-to-peer transactions between buyers and sellers. The escrow acts as an intermediary, holding SOL until the buyer confirms completion or cancels the transaction.

## Technical Implementation

### Program Details
- **Program ID:** `6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk`
- **Network:** Solana Devnet
- **Framework:** Anchor v0.31.1
- **Language:** Rust

### PDA Structure
- **Seeds:** `[b"escrow", buyer.key().as_ref(), seller.key().as_ref()]`
- **Account Size:** 82 bytes (8-byte discriminator + 74 bytes data)
- **Rent-Exempt:** Automatically handled by Anchor

### Account Schema
```rust
pub struct Escrow {
    pub buyer: Pubkey,      // 32 bytes - Buyer's wallet address
    pub seller: Pubkey,     // 32 bytes - Seller's wallet address  
    pub amount: u64,        // 8 bytes - Escrow amount in lamports
    pub is_completed: bool, // 1 byte - Completion status
    pub bump: u8,           // 1 byte - PDA bump seed
}
```

## Features

### Core Instructions

1. **Initialize Escrow** (`initialize_escrow`)
   - Creates a new escrow account using PDA
   - Transfers SOL from buyer to escrow account
   - Validates amount > 0
   - Stores buyer, seller, amount, and completion status

2. **Complete Escrow** (`complete_escrow`) 
   - Transfers escrowed SOL to seller
   - Marks escrow as completed
   - Only callable by the buyer
   - Prevents double completion

3. **Cancel Escrow** (`cancel_escrow`)
   - Refunds SOL back to buyer
   - Closes the escrow account
   - Only callable by the buyer
   - Cannot cancel completed escrows

### Security Features

- **Authorization:** Only buyers can complete or cancel their escrows
- **State Protection:** Prevents operations on already completed escrows
- **Input Validation:** Ensures positive amounts and valid public keys
- **Account Constraints:** Proper PDA derivation and ownership verification
- **Rent Protection:** Maintains rent-exempt balance during transfers

## Frontend Application

### Technology Stack
- **Framework:** React 18 with TypeScript
- **Wallet Integration:** Solana Wallet Adapter (Phantom support)
- **Blockchain Interaction:** @coral-xyz/anchor, @solana/web3.js
- **Styling:** Custom CSS with modern glass-morphism design
- **Build Tool:** Create React App

### User Interface Features
- **Wallet Connection:** Connect/disconnect Phantom wallet
- **Create Escrow:** Input seller address and SOL amount
- **Manage Escrows:** View all user's escrows with status
- **Release Funds:** Complete escrow to transfer SOL to seller
- **Cancel Escrow:** Get refund and close escrow account
- **Real-time Updates:** Automatic refresh after transactions
- **Transaction Feedback:** Success/error messages with signatures

### Design Highlights
- Responsive mobile-first design
- Glass-morphism UI with gradient backgrounds
- Real-time wallet balance and connection status
- Transaction loading states and error handling
- Abbreviated address display for better UX

## Links

- **Program Explorer (Solscan):** https://solscan.io/account/6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk?cluster=devnet
- **Program Explorer (Solana):** https://explorer.solana.com/address/6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk?cluster=devnet
- **Deployment Signature:** https://solscan.io/tx/5JbiHbmQAGraQQxjus1QLTHSfUk4hBpgJMvP2XQJHWjnkjkyoU52cgCNNd7ANKwe6ADGfEuaovFEa32xfxJVoQVZ?cluster=devnet

## How to Use

### For Buyers:

1. **Connect Wallet:** Click "Select Wallet" and connect your Phantom wallet
2. **Create Escrow:** 
   - Enter the seller's wallet address
   - Specify the amount in SOL
   - Click "Create Escrow" to initialize
3. **Manage Transaction:**
   - **Release Funds:** Click to transfer SOL to seller when satisfied
   - **Cancel Escrow:** Click to get refund if needed
4. **View Status:** Monitor all your escrows in the dashboard

### For Sellers:
- Provide your wallet address to the buyer
- Wait for escrow creation notification
- Deliver goods/services as agreed
- Receive payment when buyer releases funds

## Testing

### Test Coverage
- ✅ **Happy Path Tests:** All 3 instructions working correctly
- ✅ **Authorization Tests:** Unauthorized access prevention
- ✅ **State Tests:** Double completion/cancellation prevention
- ✅ **Validation Tests:** Invalid amounts and insufficient funds
- ✅ **Integration Tests:** End-to-end transaction flows

### Running Tests
```bash
cd anchor_project/escrow
anchor test
```

## Technical Architecture

### Smart Contract Architecture
```
Escrow Program (6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk)
├── initialize_escrow: Creates PDA, transfers SOL
├── complete_escrow: Releases funds to seller
└── cancel_escrow: Refunds buyer, closes account

PDA Derivation: sha256(escrow + buyer_pubkey + seller_pubkey + program_id)
```

### Frontend Architecture
```
React Application
├── App.tsx: Wallet providers and routing
├── SimpleEscrowApp.tsx: Main escrow interface
├── Anchor Provider: Blockchain connection
└── Wallet Adapter: Phantom wallet integration
```

### Security Considerations

1. **Program Security:**
   - PDA ensures unique escrow accounts
   - Buyer-only authorization for sensitive operations
   - State validation prevents double spending
   - Rent-exemption maintained throughout lifecycle

2. **Frontend Security:**
   - Direct interaction with deployed program
   - No backend dependencies
   - Client-side transaction signing
   - Real-time blockchain state verification

3. **Economic Security:**
   - Buyer controls fund release
   - No centralized custody of funds
   - Transparent on-chain transactions
   - Immutable transaction history

## Development Setup

### Prerequisites
- Rust 1.70+
- Solana CLI 1.18+
- Anchor CLI 0.31+
- Node.js 18+
- Phantom Wallet

### Local Development
```bash
# Clone and setup
git clone <repository>
cd anchor_project/escrow

# Install dependencies
npm install

# Build program
anchor build

# Run tests
anchor test

# Deploy to devnet
anchor deploy --provider.cluster devnet

# Frontend setup
cd ../../frontend
npm install
npm start
```

## Future Enhancements

- **Multi-token Support:** Support for SPL tokens beyond SOL
- **Dispute Resolution:** Time-based auto-refund mechanisms
- **Partial Releases:** Multiple milestone-based payments
- **Metadata:** Rich description and category support
- **Notifications:** Real-time transaction alerts
- **Mobile App:** React Native implementation

## License

MIT License - Open source and free to use

---

*Built with ❤️ using Anchor Framework and React*