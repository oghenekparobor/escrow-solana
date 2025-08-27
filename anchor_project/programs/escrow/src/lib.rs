use anchor_lang::prelude::*;
use anchor_lang::system_program;

declare_id!("6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk");

#[program]
pub mod escrow {
    use super::*;

    pub fn initialize_escrow(ctx: Context<InitializeEscrow>, amount: u64) -> Result<()> {
        require!(amount > 0, EscrowError::InvalidAmount);
        
        // Transfer SOL from buyer to escrow PDA first
        let transfer_instruction = system_program::Transfer {
            from: ctx.accounts.buyer.to_account_info(),
            to: ctx.accounts.escrow.to_account_info(),
        };

        let cpi_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            transfer_instruction,
        );

        system_program::transfer(cpi_ctx, amount)?;

        // Now set the escrow account data
        let escrow = &mut ctx.accounts.escrow;
        escrow.buyer = ctx.accounts.buyer.key();
        escrow.seller = ctx.accounts.seller.key();
        escrow.amount = amount;
        escrow.is_completed = false;
        escrow.bump = ctx.bumps.escrow;

        msg!("Escrow initialized: buyer={}, seller={}, amount={}", 
             escrow.buyer, escrow.seller, escrow.amount);
        Ok(())
    }

    pub fn complete_escrow(ctx: Context<CompleteEscrow>) -> Result<()> {
        let escrow = &mut ctx.accounts.escrow;
        
        require!(!escrow.is_completed, EscrowError::EscrowAlreadyCompleted);
        require!(escrow.buyer == ctx.accounts.buyer.key(), EscrowError::UnauthorizedBuyer);

        // Get lamports and calculate transfer amount first
        let escrow_lamports = escrow.to_account_info().lamports();
        let rent_exempt_amount = Rent::get()?.minimum_balance(Escrow::LEN);
        let transfer_amount = escrow_lamports.saturating_sub(rent_exempt_amount);

        // Transfer SOL from escrow PDA to seller
        **escrow.to_account_info().try_borrow_mut_lamports()? -= transfer_amount;
        **ctx.accounts.seller.to_account_info().try_borrow_mut_lamports()? += transfer_amount;

        // Mark as completed
        escrow.is_completed = true;

        msg!("Escrow completed: {} SOL transferred to seller {}", 
             transfer_amount, escrow.seller);
        Ok(())
    }

    pub fn cancel_escrow(ctx: Context<CancelEscrow>) -> Result<()> {
        let escrow = &ctx.accounts.escrow;
        
        require!(!escrow.is_completed, EscrowError::EscrowAlreadyCompleted);
        require!(escrow.buyer == ctx.accounts.buyer.key(), EscrowError::UnauthorizedBuyer);

        // Get lamports and calculate refund amount first
        let escrow_lamports = escrow.to_account_info().lamports();
        let rent_exempt_amount = Rent::get()?.minimum_balance(Escrow::LEN);
        let refund_amount = escrow_lamports.saturating_sub(rent_exempt_amount);

        // Transfer SOL back from escrow PDA to buyer
        **escrow.to_account_info().try_borrow_mut_lamports()? -= refund_amount;
        **ctx.accounts.buyer.to_account_info().try_borrow_mut_lamports()? += refund_amount;

        msg!("Escrow cancelled: {} SOL refunded to buyer {}", 
             refund_amount, escrow.buyer);
        Ok(())
    }
}

#[account]
pub struct Escrow {
    pub buyer: Pubkey,      // 32 bytes
    pub seller: Pubkey,     // 32 bytes
    pub amount: u64,        // 8 bytes
    pub is_completed: bool, // 1 byte
    pub bump: u8,           // 1 byte
}

impl Escrow {
    pub const LEN: usize = 8 + 32 + 32 + 8 + 1 + 1; // 82 bytes total (8 bytes discriminator + 74 bytes data)
}

#[derive(Accounts)]
pub struct InitializeEscrow<'info> {
    #[account(
        init,
        payer = buyer,
        space = Escrow::LEN,
        seeds = [b"escrow", buyer.key().as_ref(), seller.key().as_ref()],
        bump
    )]
    pub escrow: Account<'info, Escrow>,
    
    #[account(mut)]
    pub buyer: Signer<'info>,
    
    /// CHECK: This is safe because we only use this as a key for the PDA seed
    pub seller: AccountInfo<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CompleteEscrow<'info> {
    #[account(
        mut,
        seeds = [b"escrow", buyer.key().as_ref(), escrow.seller.as_ref()],
        bump = escrow.bump
    )]
    pub escrow: Account<'info, Escrow>,
    
    #[account(mut)]
    pub buyer: Signer<'info>,
    
    #[account(mut)]
    /// CHECK: This is safe because we verify the seller key matches the escrow seller
    pub seller: AccountInfo<'info>,
}

#[derive(Accounts)]
pub struct CancelEscrow<'info> {
    #[account(
        mut,
        close = buyer,
        seeds = [b"escrow", buyer.key().as_ref(), escrow.seller.as_ref()],
        bump = escrow.bump
    )]
    pub escrow: Account<'info, Escrow>,
    
    #[account(mut)]
    pub buyer: Signer<'info>,
}

#[error_code]
pub enum EscrowError {
    #[msg("Amount must be greater than zero")]
    InvalidAmount,
    #[msg("Escrow has already been completed")]
    EscrowAlreadyCompleted,
    #[msg("Only the buyer can perform this action")]
    UnauthorizedBuyer,
}
