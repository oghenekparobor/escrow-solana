import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Escrow } from "../target/types/escrow";
import { PublicKey, Keypair, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { expect } from "chai";

describe("escrow", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.escrow as Program<Escrow>;
  const provider = anchor.AnchorProvider.env();

  let buyer: Keypair;
  let seller: Keypair;
  let escrowPda: PublicKey;
  let escrowBump: number;

  beforeEach(async () => {
    buyer = Keypair.generate();
    seller = Keypair.generate();

    // Airdrop SOL to buyer for testing
    await provider.connection.requestAirdrop(buyer.publicKey, 2 * LAMPORTS_PER_SOL);
    await provider.connection.requestAirdrop(seller.publicKey, 1 * LAMPORTS_PER_SOL);

    // Wait for airdrop to confirm
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Derive PDA
    [escrowPda, escrowBump] = PublicKey.findProgramAddressSync(
      [Buffer.from("escrow"), buyer.publicKey.toBuffer(), seller.publicKey.toBuffer()],
      program.programId
    );
  });

  describe("Happy Path Tests", () => {
    it("Creates escrow successfully", async () => {
      const escrowAmount = 0.5 * LAMPORTS_PER_SOL;
      
      const tx = await program.methods
        .initializeEscrow(new anchor.BN(escrowAmount))
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
          seller: seller.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([buyer])
        .rpc();

      console.log("Create escrow transaction signature:", tx);

      // Verify escrow account was created with correct data
      const escrowAccount = await program.account.escrow.fetch(escrowPda);
      expect(escrowAccount.buyer.toString()).to.equal(buyer.publicKey.toString());
      expect(escrowAccount.seller.toString()).to.equal(seller.publicKey.toString());
      expect(escrowAccount.amount.toNumber()).to.equal(escrowAmount);
      expect(escrowAccount.isCompleted).to.be.false;
      expect(escrowAccount.bump).to.equal(escrowBump);

      // Verify escrow PDA has the SOL
      const escrowBalance = await provider.connection.getBalance(escrowPda);
      expect(escrowBalance).to.be.greaterThan(escrowAmount);
    });

    it("Completes escrow successfully", async () => {
      const escrowAmount = 0.3 * LAMPORTS_PER_SOL;
      
      // First create the escrow
      await program.methods
        .initializeEscrow(new anchor.BN(escrowAmount))
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
          seller: seller.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([buyer])
        .rpc();

      const sellerBalanceBefore = await provider.connection.getBalance(seller.publicKey);

      // Complete the escrow
      const tx = await program.methods
        .completeEscrow()
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
          seller: seller.publicKey,
        })
        .signers([buyer])
        .rpc();

      console.log("Complete escrow transaction signature:", tx);

      // Verify escrow is marked as completed
      const escrowAccount = await program.account.escrow.fetch(escrowPda);
      expect(escrowAccount.isCompleted).to.be.true;

      // Verify seller received the funds
      const sellerBalanceAfter = await provider.connection.getBalance(seller.publicKey);
      expect(sellerBalanceAfter).to.be.greaterThan(sellerBalanceBefore);
    });

    it("Cancels escrow successfully", async () => {
      const escrowAmount = 0.2 * LAMPORTS_PER_SOL;
      
      // First create the escrow
      await program.methods
        .initializeEscrow(new anchor.BN(escrowAmount))
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
          seller: seller.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([buyer])
        .rpc();

      const buyerBalanceBefore = await provider.connection.getBalance(buyer.publicKey);

      // Cancel the escrow
      const tx = await program.methods
        .cancelEscrow()
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
        })
        .signers([buyer])
        .rpc();

      console.log("Cancel escrow transaction signature:", tx);

      // Verify buyer received refund
      const buyerBalanceAfter = await provider.connection.getBalance(buyer.publicKey);
      expect(buyerBalanceAfter).to.be.greaterThan(buyerBalanceBefore);

      // Verify escrow account is closed
      try {
        await program.account.escrow.fetch(escrowPda);
        expect.fail("Escrow account should have been closed");
      } catch (error) {
        expect(error.toString()).to.include("Account does not exist");
      }
    });
  });

  describe("Unhappy Path Tests", () => {
    it("Fails when creating escrow with zero amount", async () => {
      try {
        await program.methods
          .initializeEscrow(new anchor.BN(0))
          .accounts({
            escrow: escrowPda,
            buyer: buyer.publicKey,
            seller: seller.publicKey,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([buyer])
          .rpc();
        
        expect.fail("Should have failed with zero amount");
      } catch (error) {
        expect(error.toString()).to.include("InvalidAmount");
      }
    });

    it("Fails when seller tries to complete escrow", async () => {
      const escrowAmount = 0.3 * LAMPORTS_PER_SOL;
      
      // Create escrow first
      await program.methods
        .initializeEscrow(new anchor.BN(escrowAmount))
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
          seller: seller.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([buyer])
        .rpc();

      // Try to complete with seller as signer (should fail)
      try {
        await program.methods
          .completeEscrow()
          .accounts({
            escrow: escrowPda,
            buyer: seller.publicKey, // Wrong! Should be buyer
            seller: seller.publicKey,
          })
          .signers([seller])
          .rpc();
        
        expect.fail("Should have failed with unauthorized buyer");
      } catch (error) {
        expect(error.toString()).to.include("UnauthorizedBuyer");
      }
    });

    it("Fails when seller tries to cancel escrow", async () => {
      const escrowAmount = 0.3 * LAMPORTS_PER_SOL;
      
      // Create escrow first
      await program.methods
        .initializeEscrow(new anchor.BN(escrowAmount))
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
          seller: seller.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([buyer])
        .rpc();

      // Try to cancel with seller as signer (should fail)
      try {
        await program.methods
          .cancelEscrow()
          .accounts({
            escrow: escrowPda,
            buyer: seller.publicKey, // Wrong! Should be buyer
          })
          .signers([seller])
          .rpc();
        
        expect.fail("Should have failed with unauthorized buyer");
      } catch (error) {
        expect(error.toString()).to.include("UnauthorizedBuyer");
      }
    });

    it("Fails to complete already completed escrow", async () => {
      const escrowAmount = 0.3 * LAMPORTS_PER_SOL;
      
      // Create and complete escrow
      await program.methods
        .initializeEscrow(new anchor.BN(escrowAmount))
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
          seller: seller.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([buyer])
        .rpc();

      await program.methods
        .completeEscrow()
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
          seller: seller.publicKey,
        })
        .signers([buyer])
        .rpc();

      // Try to complete again (should fail)
      try {
        await program.methods
          .completeEscrow()
          .accounts({
            escrow: escrowPda,
            buyer: buyer.publicKey,
            seller: seller.publicKey,
          })
          .signers([buyer])
          .rpc();
        
        expect.fail("Should have failed with already completed");
      } catch (error) {
        expect(error.toString()).to.include("EscrowAlreadyCompleted");
      }
    });

    it("Fails to cancel already completed escrow", async () => {
      const escrowAmount = 0.3 * LAMPORTS_PER_SOL;
      
      // Create and complete escrow
      await program.methods
        .initializeEscrow(new anchor.BN(escrowAmount))
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
          seller: seller.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([buyer])
        .rpc();

      await program.methods
        .completeEscrow()
        .accounts({
          escrow: escrowPda,
          buyer: buyer.publicKey,
          seller: seller.publicKey,
        })
        .signers([buyer])
        .rpc();

      // Try to cancel completed escrow (should fail)
      try {
        await program.methods
          .cancelEscrow()
          .accounts({
            escrow: escrowPda,
            buyer: buyer.publicKey,
          })
          .signers([buyer])
          .rpc();
        
        expect.fail("Should have failed with already completed");
      } catch (error) {
        expect(error.toString()).to.include("EscrowAlreadyCompleted");
      }
    });

    it("Fails with insufficient funds", async () => {
      const poorBuyer = Keypair.generate();
      const escrowAmount = 10 * LAMPORTS_PER_SOL; // More than airdrop amount
      
      // Minimal airdrop
      await provider.connection.requestAirdrop(poorBuyer.publicKey, 0.1 * LAMPORTS_PER_SOL);
      await new Promise(resolve => setTimeout(resolve, 1000));

      const [poorEscrowPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("escrow"), poorBuyer.publicKey.toBuffer(), seller.publicKey.toBuffer()],
        program.programId
      );

      try {
        await program.methods
          .initializeEscrow(new anchor.BN(escrowAmount))
          .accounts({
            escrow: poorEscrowPda,
            buyer: poorBuyer.publicKey,
            seller: seller.publicKey,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([poorBuyer])
          .rpc();
        
        expect.fail("Should have failed with insufficient funds");
      } catch (error) {
        expect(error.toString()).to.include("insufficient");
      }
    });
  });
});
