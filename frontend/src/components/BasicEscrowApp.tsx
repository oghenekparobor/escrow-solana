import React, { useState, useEffect } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { 
    PublicKey, 
    LAMPORTS_PER_SOL,
    SystemProgram,
    Transaction,
    TransactionInstruction
} from '@solana/web3.js';

const PROGRAM_ID = new PublicKey('6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk');

const BasicEscrowApp: React.FC = () => {
    const { connection } = useConnection();
    const { publicKey, sendTransaction } = useWallet();
    const [sellerAddress, setSellerAddress] = useState('');
    const [amount, setAmount] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const formatAddress = (address: PublicKey) => {
        const str = address.toString();
        return `${str.slice(0, 4)}...${str.slice(-4)}`;
    };

    const createEscrowBasic = async () => {
        if (!publicKey || !sellerAddress || !amount) {
            setMessage({ type: 'error', text: 'Please fill in all fields and connect wallet' });
            return;
        }

        try {
            setLoading(true);
            
            const sellerPubkey = new PublicKey(sellerAddress);
            const escrowAmount = parseFloat(amount) * LAMPORTS_PER_SOL;

            // Create a simple SOL transfer to demonstrate the wallet connection works
            const transferInstruction = SystemProgram.transfer({
                fromPubkey: publicKey,
                toPubkey: sellerPubkey,
                lamports: Math.floor(escrowAmount),
            });

            const transaction = new Transaction().add(transferInstruction);
            
            const signature = await sendTransaction(transaction, connection);
            await connection.confirmTransaction(signature, 'confirmed');

            setMessage({ 
                type: 'success', 
                text: `Direct transfer completed successfully! Signature: ${signature}` 
            });
            setSellerAddress('');
            setAmount('');
        } catch (error: any) {
            console.error('Error with transfer:', error);
            setMessage({ type: 'error', text: `Transfer failed: ${error.message}` });
        } finally {
            setLoading(false);
        }
    };

    if (!publicKey) {
        return (
            <div className="escrow-container">
                <div className="escrow-section">
                    <h2>Welcome to Solana Escrow dApp</h2>
                    <p style={{ textAlign: 'center', fontSize: '18px', marginBottom: '30px' }}>
                        Please connect your wallet to start testing the dApp.
                    </p>
                    <div style={{ textAlign: 'center' }}>
                        <p>🔐 Secure peer-to-peer transactions</p>
                        <p>💰 SOL-based escrow service</p>
                        <p>⚡ Built on Solana blockchain</p>
                        <p>🌐 Deployed on Devnet</p>
                        <p>🛠️ Program ID: {formatAddress(PROGRAM_ID)}</p>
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
                    <strong>Program ID:</strong> {formatAddress(PROGRAM_ID)} <br/>
                    <strong>Network:</strong> Devnet
                </div>
            )}

            {message && (
                <div className={message.type === 'success' ? 'success' : 'error'}>
                    {message.text}
                </div>
            )}

            <div className="escrow-container">
                <div className="escrow-section">
                    <h2>Test Wallet Connection</h2>
                    <p>First, let's test your wallet connection with a simple SOL transfer:</p>
                    
                    <div className="form-group">
                        <label htmlFor="seller">Recipient Address:</label>
                        <input
                            id="seller"
                            type="text"
                            placeholder="Enter recipient's public key"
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
                            max="0.1"
                            placeholder="Small amount for testing (max 0.1 SOL)"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                        />
                    </div>
                    <button 
                        className="btn" 
                        onClick={createEscrowBasic}
                        disabled={loading || !sellerAddress || !amount || parseFloat(amount) > 0.1}
                    >
                        {loading ? 'Processing...' : 'Send Test Transfer'}
                    </button>
                    <p style={{ fontSize: '14px', marginTop: '10px', opacity: 0.8 }}>
                        This will send SOL directly to test wallet connectivity.<br/>
                        Once this works, we can test the full escrow program.
                    </p>
                </div>

                <div className="escrow-section">
                    <h2>Escrow Program Details</h2>
                    <div style={{ textAlign: 'left', fontSize: '14px' }}>
                        <h3>Program Information:</h3>
                        <p><strong>Program ID:</strong> {PROGRAM_ID.toString()}</p>
                        <p><strong>Network:</strong> Solana Devnet</p>
                        <p><strong>Status:</strong> ✅ Deployed and Active</p>
                        
                        <h3>Available Instructions:</h3>
                        <ul>
                            <li><strong>initialize_escrow</strong> - Create escrow with PDA</li>
                            <li><strong>complete_escrow</strong> - Release funds to seller</li>
                            <li><strong>cancel_escrow</strong> - Refund buyer and close</li>
                        </ul>
                        
                        <h3>PDA Structure:</h3>
                        <p>Seeds: ["escrow", buyer_pubkey, seller_pubkey]</p>
                        
                        <h3>Next Steps:</h3>
                        <p>Once wallet connectivity is confirmed, we can enable the full escrow functionality.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BasicEscrowApp;
