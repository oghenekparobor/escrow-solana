# 🤝 Solana Escrow dApp

A complete decentralized escrow application built on Solana using Anchor framework. This dApp enables secure peer-to-peer transactions between buyers and sellers with trustless fund management.

## 🚀 Live Demo

- **Frontend:** [Deploy your own using the build folder]
- **Program Explorer:** [Solscan Devnet](https://solscan.io/account/6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk?cluster=devnet)
- **Network:** Solana Devnet

## 🎯 Project Overview

This project demonstrates a complete Solana dApp implementation featuring:

- **Smart Contract:** Rust-based Anchor program with 3 core instructions
- **Frontend:** React + TypeScript with wallet integration
- **Security:** PDA-based escrow accounts with buyer authorization
- **Testing:** Comprehensive test suite covering happy and unhappy paths

## 🏗️ Architecture

### Smart Contract (Anchor Program)
```
Program ID: 6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk
Network: Solana Devnet
Framework: Anchor v0.31.1
```

### Instructions
1. **`initialize_escrow`** - Creates escrow with PDA, transfers SOL from buyer
2. **`complete_escrow`** - Releases funds to seller (buyer authorization required)
3. **`cancel_escrow`** - Refunds buyer and closes account (buyer authorization required)

### PDA Structure
- **Seeds:** `[b"escrow", buyer_pubkey, seller_pubkey]`
- **Account Size:** 82 bytes
- **Rent Exempt:** Automatically maintained

## 📁 Project Structure

```
├── anchor_project/escrow/          # Anchor program
│   ├── programs/escrow/src/lib.rs  # Main program code
│   ├── tests/escrow.ts             # Comprehensive test suite
│   ├── Anchor.toml                 # Anchor configuration
│   └── target/                     # Build artifacts & IDL
├── frontend/                       # React frontend
│   ├── src/components/             # React components
│   ├── src/escrow.json            # Program IDL
│   └── build/                      # Production build
└── PROJECT_DESCRIPTION.md         # Detailed documentation
```

## 🛠️ Development Setup

### Prerequisites
- Rust 1.70+
- Solana CLI 1.18+
- Anchor CLI 0.31+
- Node.js 18+
- Phantom Wallet (for testing)

### Install Dependencies
```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/v1.18.0/install)"

# Install Anchor
npm install -g @coral-xyz/anchor-cli
```

### Clone & Setup
```bash
git clone <your-repo>
cd program-oghenekparobor

# Setup Anchor program
cd anchor_project/escrow
npm install

# Setup frontend
cd ../../frontend
npm install
```

## 🧪 Testing

### Run Program Tests
```bash
cd anchor_project/escrow
anchor test
```

### Test Coverage
- ✅ Happy path: All instructions working correctly
- ✅ Authorization: Unauthorized access prevention
- ✅ State validation: Double completion/cancellation prevention
- ✅ Edge cases: Invalid amounts, insufficient funds
- ✅ Integration: End-to-end transaction flows

## 🚀 Deployment

### Deploy to Devnet
```bash
cd anchor_project/escrow

# Configure for devnet
solana config set --url https://api.devnet.solana.com

# Build and deploy
anchor build
anchor deploy --provider.cluster devnet
```

### Frontend Development
```bash
cd frontend

# Start development server
npm start

# Build for production
npm run build
```

## 🎮 How to Use

### For Buyers:
1. **Connect Wallet** - Use Phantom wallet on Devnet
2. **Create Escrow** - Enter seller address and SOL amount
3. **Manage Escrow** - Release funds or cancel transaction
4. **Track Status** - View all your escrows in the dashboard

### For Sellers:
1. **Provide Address** - Share your wallet address with buyer
2. **Wait for Escrow** - Buyer creates escrow with your address
3. **Deliver Service** - Complete the agreed transaction
4. **Receive Payment** - Funds released when buyer completes escrow

## 🔒 Security Features

- **PDA-Based Accounts:** Deterministic addresses prevent account confusion
- **Buyer Authorization:** Only buyers can complete or cancel their escrows
- **State Protection:** Prevents double completion or cancellation
- **Rent Exemption:** Maintains minimum balance requirements
- **Input Validation:** Ensures positive amounts and valid addresses

## 🧩 Key Components

### Smart Contract (`lib.rs`)
```rust
#[account]
pub struct Escrow {
    pub buyer: Pubkey,      // Buyer's wallet
    pub seller: Pubkey,     // Seller's wallet  
    pub amount: u64,        // Escrow amount in lamports
    pub is_completed: bool, // Completion status
    pub bump: u8,           // PDA bump seed
}
```

### Frontend Components
- **App.tsx** - Wallet providers and main layout
- **SimpleEscrowApp.tsx** - Complete escrow interface
- **MinimalEscrowApp.tsx** - Testing/debugging component

## 📊 Program Statistics

- **Deployment Size:** ~238KB
- **Account Rent:** ~0.0015 SOL per escrow
- **Transaction Fees:** ~0.000005 SOL per instruction
- **Network:** Devnet (free transactions)

## 🌟 Features

- **Trustless Transactions** - No intermediary required
- **Instant Settlement** - Immediate fund transfers
- **Low Fees** - Minimal Solana transaction costs
- **Transparent** - All transactions on-chain
- **User-Friendly** - Intuitive web interface

## 🛣️ Roadmap

- [ ] Multi-token support (SPL tokens)
- [ ] Dispute resolution mechanisms
- [ ] Partial release functionality
- [ ] Mobile app development
- [ ] Mainnet deployment
- [ ] Integration with other DeFi protocols

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🔗 Links

- **Solana Explorer:** [View Program](https://explorer.solana.com/address/6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk?cluster=devnet)
- **Solscan:** [View Transactions](https://solscan.io/account/6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk?cluster=devnet)
- **Anchor Docs:** [anchor-lang.com](https://anchor-lang.com)
- **Solana Docs:** [docs.solana.com](https://docs.solana.com)

## 📞 Support

For questions or issues:
1. Check the test suite for usage examples
2. Review the PROJECT_DESCRIPTION.md for detailed documentation
3. Create an issue in the repository

---

*Built with ❤️ using Anchor Framework and React*