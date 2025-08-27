import React, { useState, useEffect, useCallback } from 'react';
import { Buffer } from 'buffer';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { 
    PublicKey, 
    LAMPORTS_PER_SOL,
    SystemProgram,
    Transaction
} from '@solana/web3.js';
import { Program, AnchorProvider, BN, Idl } from '@coral-xyz/anchor';
import idl from '../escrow.json';

const PROGRAM_ID = new PublicKey('6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk');

interface EscrowAccount {
    publicKey: PublicKey;
    account: {
        buyer: PublicKey;
        seller: PublicKey;
        amount: BN;
        isCompleted: boolean;
        bump: number;
    };
}

const SimpleEscrowApp: React.FC = () => {
    const { connection } = useConnection();
    const { publicKey, sendTransaction } = useWallet();
    const [sellerAddress, setSellerAddress] = useState('');
    const [amount, setAmount] = useState('');
    const [escrows, setEscrows] = useState<EscrowAccount[]>([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const getProgram = useCallback(() => {
        if (!publicKey) return null;
        
        const wallet = {
            publicKey,
            signTransaction: async (tx: Transaction) => {
                return await sendTransaction(tx, connection);
            },
            signAllTransactions: async (txs: Transaction[]) => {
                const signedTxs = [];
                for (const tx of txs) {
                    signedTxs.push(await sendTransaction(tx, connection));
                }
                return signedTxs;
            }
        };

        const provider = new AnchorProvider(
            connection,
            wallet as any,
            { commitment: 'confirmed' }
        );

        return new Program(idl as Idl, provider);
    }, [connection, publicKey, sendTransaction]);

    const fetchEscrows = useCallback(async () => {
        if (!publicKey) return;
        
        const program = getProgram();
        if (!program) return;

        try {
            setLoading(true);
            // Simplified approach - get all program accounts manually
            const accounts = await connection.getProgramAccounts(program.programId, {
                filters: [
                    {
                        memcmp: {
                            offset: 8, // Skip discriminator
                            bytes: publicKey.toBase58()
                        }
                    }
                ]
            });
            
            const escrowAccounts: EscrowAccount[] = [];
            for (const { pubkey, account } of accounts) {
                try {
                    const decoded = program.coder.accounts.decode('escrow', account.data);
                    escrowAccounts.push({
                        publicKey: pubkey,
                        account: decoded
                    });
                } catch (e) {
                    console.error('Failed to decode account:', e);
                }
            }
            
            setEscrows(escrowAccounts);
        } catch (error) {
            console.error('Error fetching escrows:', error);
            setMessage({ type: 'error', text: 'Failed to fetch escrows' });
        } finally {
            setLoading(false);
        }
    }, [publicKey, getProgram, connection]);

    useEffect(() => {
        if (publicKey) {
            fetchEscrows();
        } else {
            setEscrows([]);
        }
    }, [publicKey, fetchEscrows]);

    const createEscrow = async () => {
        if (!publicKey || !sellerAddress || !amount) {
            setMessage({ type: 'error', text: 'Please fill in all fields and connect wallet' });
            return;
        }

        const program = getProgram();
        if (!program) return;

        try {
            setLoading(true);
            
            const sellerPubkey = new PublicKey(sellerAddress);
            const escrowAmount = new BN(parseFloat(amount) * LAMPORTS_PER_SOL);

            const [escrowPda] = PublicKey.findProgramAddressSync(
                [
                    Buffer.from('escrow', 'utf8'), 
                    publicKey.toBuffer(), 
                    sellerPubkey.toBuffer()
                ],
                program.programId
            );

            const tx = await program.methods
                .initializeEscrow(escrowAmount)
                .accounts({
                    escrow: escrowPda,
                    buyer: publicKey,
                    seller: sellerPubkey,
                    systemProgram: SystemProgram.programId,
                })
                .transaction();

            const signature = await sendTransaction(tx, connection);
            await connection.confirmTransaction(signature, 'confirmed');

            setMessage({ type: 'success', text: `Escrow created successfully! Signature: ${signature}` });
            setSellerAddress('');
            setAmount('');
            await fetchEscrows();
        } catch (error: any) {
            console.error('Error creating escrow:', error);
            setMessage({ type: 'error', text: `Failed to create escrow: ${error.message}` });
        } finally {
            setLoading(false);
        }
    };

    const completeEscrow = async (escrowPda: PublicKey, seller: PublicKey) => {
        if (!publicKey) return;

        const program = getProgram();
        if (!program) return;

        try {
            setLoading(true);

            const tx = await program.methods
                .completeEscrow()
                .accounts({
                    escrow: escrowPda,
                    buyer: publicKey,
                    seller: seller,
                })
                .transaction();

            const signature = await sendTransaction(tx, connection);
            await connection.confirmTransaction(signature, 'confirmed');

            setMessage({ type: 'success', text: `Escrow completed successfully! Signature: ${signature}` });
            await fetchEscrows();
        } catch (error: any) {
            console.error('Error completing escrow:', error);
            setMessage({ type: 'error', text: `Failed to complete escrow: ${error.message}` });
        } finally {
            setLoading(false);
        }
    };

    const cancelEscrow = async (escrowPda: PublicKey) => {
        if (!publicKey) return;

        const program = getProgram();
        if (!program) return;

        try {
            setLoading(true);

            const tx = await program.methods
                .cancelEscrow()
                .accounts({
                    escrow: escrowPda,
                    buyer: publicKey,
                })
                .transaction();

            const signature = await sendTransaction(tx, connection);
            await connection.confirmTransaction(signature, 'confirmed');

            setMessage({ type: 'success', text: `Escrow cancelled successfully! Signature: ${signature}` });
            await fetchEscrows();
        } catch (error: any) {
            console.error('Error cancelling escrow:', error);
            setMessage({ type: 'error', text: `Failed to cancel escrow: ${error.message}` });
        } finally {
            setLoading(false);
        }
    };

    const formatAddress = (address: PublicKey) => {
        const str = address.toString();
        return `${str.slice(0, 4)}...${str.slice(-4)}`;
    };

    const formatSOL = (lamports: BN) => {
        return (lamports.toNumber() / LAMPORTS_PER_SOL).toFixed(4);
    };

    if (!publicKey) {
        return (
            <div className="escrow-container">
                <div className="escrow-section">
                    <h2>Welcome to Solana Escrow dApp</h2>
                    <p style={{ textAlign: 'center', fontSize: '18px', marginBottom: '30px' }}>
                        Please connect your wallet to start using the escrow service.
                    </p>
                    <div style={{ textAlign: 'center' }}>
                        <p>🔐 Secure peer-to-peer transactions</p>
                        <p>💰 SOL-based escrow service</p>
                        <p>⚡ Built on Solana blockchain</p>
                        <p>🌐 Deployed on Devnet</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            {publicKey && (
                <div className="wallet-info">
                    <strong>Connected Wallet:</strong> {formatAddress(publicKey)} <br/>
                    <strong>Program ID:</strong> {formatAddress(PROGRAM_ID)}
                </div>
            )}

            {message && (
                <div className={message.type === 'success' ? 'success' : 'error'}>
                    {message.text}
                </div>
            )}

            <div className="escrow-container">
                <div className="escrow-section">
                    <h2>Create New Escrow</h2>
                    <div className="form-group">
                        <label htmlFor="seller">Seller Wallet Address:</label>
                        <input
                            id="seller"
                            type="text"
                            placeholder="Enter seller's public key"
                            value={sellerAddress}
                            onChange={(e) => setSellerAddress(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="amount">Amount (SOL):</label>
                        <input
                            id="amount"
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="Enter amount in SOL"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                        />
                    </div>
                    <button 
                        className="btn" 
                        onClick={createEscrow}
                        disabled={loading || !sellerAddress || !amount}
                    >
                        {loading ? 'Creating...' : 'Create Escrow'}
                    </button>
                </div>

                <div className="escrow-section">
                    <h2>Your Escrows ({escrows.length})</h2>
                    {loading && <div className="loading">Loading escrows...</div>}
                    
                    {!loading && escrows.length === 0 && (
                        <p style={{ textAlign: 'center', color: 'rgba(255, 255, 255, 0.7)' }}>
                            No escrows found. Create your first escrow to get started!
                        </p>
                    )}

                    {escrows.map((escrow) => (
                        <div key={escrow.publicKey.toString()} className="escrow-item">
                            <div className="escrow-details">
                                <div className="escrow-detail">
                                    <div className="escrow-detail-label">Seller:</div>
                                    <div className="escrow-detail-value">
                                        {formatAddress(escrow.account.seller)}
                                    </div>
                                </div>
                                <div className="escrow-detail">
                                    <div className="escrow-detail-label">Amount:</div>
                                    <div className="escrow-detail-value escrow-amount">
                                        {formatSOL(escrow.account.amount)} SOL
                                    </div>
                                </div>
                                <div className="escrow-detail">
                                    <div className="escrow-detail-label">Status:</div>
                                    <div className="escrow-detail-value">
                                        <span className={`escrow-status ${
                                            escrow.account.isCompleted ? 'status-completed' : 'status-active'
                                        }`}>
                                            {escrow.account.isCompleted ? 'Completed' : 'Active'}
                                        </span>
                                    </div>
                                </div>
                                <div className="escrow-detail">
                                    <div className="escrow-detail-label">PDA:</div>
                                    <div className="escrow-detail-value">
                                        {formatAddress(escrow.publicKey)}
                                    </div>
                                </div>
                            </div>

                            {!escrow.account.isCompleted && (
                                <div className="escrow-actions">
                                    <button
                                        className="btn btn-secondary"
                                        onClick={() => completeEscrow(escrow.publicKey, escrow.account.seller)}
                                        disabled={loading}
                                    >
                                        Release Funds
                                    </button>
                                    <button
                                        className="btn btn-danger"
                                        onClick={() => cancelEscrow(escrow.publicKey)}
                                        disabled={loading}
                                    >
                                        Cancel Escrow
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default SimpleEscrowApp;
