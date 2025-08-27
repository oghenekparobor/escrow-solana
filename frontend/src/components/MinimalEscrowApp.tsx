import React, { useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { 
    PublicKey, 
    LAMPORTS_PER_SOL,
    SystemProgram,
    Transaction
} from '@solana/web3.js';

const PROGRAM_ID = new PublicKey('6uF2uKGEcDomBfrN1Ui6seM7ZxmqNAZfPvFy5HZLnxkk');

const MinimalEscrowApp: React.FC = () => {
    const { connection } = useConnection();
    const { publicKey, sendTransaction } = useWallet();
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [balance, setBalance] = useState<number | null>(null);

    const formatAddress = (address: PublicKey) => {
        const str = address.toString();
        return `${str.slice(0, 8)}...${str.slice(-8)}`;
    };

    const checkBalance = async () => {
        if (!publicKey) return;
        try {
            const bal = await connection.getBalance(publicKey);
            setBalance(bal / LAMPORTS_PER_SOL);
            setMessage({ type: 'success', text: `Balance loaded: ${(bal / LAMPORTS_PER_SOL).toFixed(4)} SOL` });
        } catch (error: any) {
            setMessage({ type: 'error', text: `Failed to check balance: ${error.message}` });
        }
    };

    const testConnection = async () => {
        try {
            setMessage({ type: 'success', text: 'Testing connection...' });
            const slot = await connection.getSlot();
            const blockhash = await connection.getLatestBlockhash();
            setMessage({ 
                type: 'success', 
                text: `✅ Connected to Devnet! Current slot: ${slot}, Blockhash: ${blockhash.blockhash.slice(0, 8)}...` 
            });
        } catch (error: any) {
            setMessage({ type: 'error', text: `Connection test failed: ${error.message}` });
        }
    };

    const checkProgramAccount = async () => {
        try {
            const accountInfo = await connection.getAccountInfo(PROGRAM_ID);
            if (accountInfo) {
                setMessage({ 
                    type: 'success', 
                    text: `✅ Escrow program found! Size: ${accountInfo.data.length} bytes, Owner: ${accountInfo.owner.toString().slice(0, 8)}...` 
                });
            } else {
                setMessage({ type: 'error', text: '❌ Escrow program not found' });
            }
        } catch (error: any) {
            setMessage({ type: 'error', text: `Program check failed: ${error.message}` });
        }
    };

    if (!publicKey) {
        return (
            <div className="escrow-container">
                <div className="escrow-section">
                    <h2>🔗 Solana Escrow dApp</h2>
                    <p style={{ textAlign: 'center', fontSize: '18px', marginBottom: '30px' }}>
                        Connect your wallet to begin testing the escrow functionality.
                    </p>
                    <div style={{ textAlign: 'center', lineHeight: '1.8' }}>
                        <p>🔐 <strong>Secure:</strong> Trustless peer-to-peer transactions</p>
                        <p>💰 <strong>Simple:</strong> SOL-based escrow service</p>
                        <p>⚡ <strong>Fast:</strong> Built on Solana blockchain</p>
                        <p>🌐 <strong>Live:</strong> Deployed on Devnet</p>
                        <p>🆔 <strong>Program:</strong> {formatAddress(PROGRAM_ID)}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="wallet-info">
                <strong>🔗 Connected:</strong> {formatAddress(publicKey)} <br/>
                <strong>💰 Balance:</strong> {balance !== null ? `${balance.toFixed(4)} SOL` : 'Click to check'} <br/>
                <strong>🏦 Program:</strong> {formatAddress(PROGRAM_ID)} <br/>
                <strong>🌐 Network:</strong> Solana Devnet
            </div>

            {message && (
                <div className={message.type === 'success' ? 'success' : 'error'}>
                    {message.text}
                </div>
            )}

            <div className="escrow-container">
                <div className="escrow-section">
                    <h2>🧪 Connection Tests</h2>
                    <p>Let's verify everything is working step by step:</p>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        <button className="btn" onClick={checkBalance}>
                            💰 Check Wallet Balance
                        </button>
                        
                        <button className="btn btn-secondary" onClick={testConnection}>
                            🌐 Test Devnet Connection
                        </button>
                        
                        <button className="btn btn-secondary" onClick={checkProgramAccount}>
                            🔍 Verify Escrow Program
                        </button>
                    </div>
                    
                    <div style={{ marginTop: '20px', padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '10px', fontSize: '14px' }}>
                        <strong>Next Steps:</strong>
                        <ol style={{ marginTop: '10px', paddingLeft: '20px' }}>
                            <li>✅ Connect wallet (completed)</li>
                            <li>🔄 Test connection and balance</li>
                            <li>🔄 Verify escrow program is deployed</li>
                            <li>🚀 Enable full escrow functionality</li>
                        </ol>
                    </div>
                </div>

                <div className="escrow-section">
                    <h2>📋 Program Information</h2>
                    <div style={{ textAlign: 'left', fontSize: '14px', lineHeight: '1.6' }}>
                        <p><strong>Program ID:</strong><br/>{PROGRAM_ID.toString()}</p>
                        
                        <p><strong>Network:</strong> Solana Devnet</p>
                        
                        <p><strong>Instructions Available:</strong></p>
                        <ul style={{ marginLeft: '20px' }}>
                            <li><code>initialize_escrow</code> - Create new escrow</li>
                            <li><code>complete_escrow</code> - Release funds to seller</li>
                            <li><code>cancel_escrow</code> - Refund and close</li>
                        </ul>
                        
                        <p><strong>Explorer Links:</strong></p>
                        <ul style={{ marginLeft: '20px' }}>
                            <li><a href={`https://explorer.solana.com/address/${PROGRAM_ID.toString()}?cluster=devnet`} target="_blank" rel="noopener noreferrer" style={{ color: '#4ade80' }}>Solana Explorer</a></li>
                            <li><a href={`https://solscan.io/account/${PROGRAM_ID.toString()}?cluster=devnet`} target="_blank" rel="noopener noreferrer" style={{ color: '#4ade80' }}>Solscan</a></li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MinimalEscrowApp;
