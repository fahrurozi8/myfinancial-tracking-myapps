import React from 'react';
import { Wallet, Trash2, Edit2 } from 'lucide-react';

const formatIDR = (value) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(value);
};

const WalletCard = ({ wallet, onEdit, onDelete }) => {
    return (
        <div 
            className="wallet-card" 
            style={{ '--wallet-color': wallet.color || '#4F46E5' }}
        >
            <div className="wallet-card-bg-glow"></div>
            <div className="wallet-card-header">
                <div className="wallet-icon-wrapper">
                    <Wallet size={20} className="wallet-icon" />
                </div>
                <div className="wallet-actions">
                    {onEdit && (
                        <button className="wallet-action-btn edit" onClick={() => onEdit(wallet)} title="Edit Wallet">
                            <Edit2 size={14} />
                        </button>
                    )}
                    {onDelete && (
                        <button className="wallet-action-btn delete" onClick={() => onDelete(wallet.id)} title="Hapus Wallet">
                            <Trash2 size={14} />
                        </button>
                    )}
                </div>
            </div>
            
            <div className="wallet-card-body">
                <span className="wallet-name">{wallet.name}</span>
                <span className="wallet-balance">{formatIDR(wallet.balance)}</span>
            </div>
            
            <div className="wallet-card-footer">
                <div className="wallet-indicator-dot"></div>
                <span className="wallet-status">Aktif</span>
            </div>
        </div>
    );
};

export default WalletCard;
export { formatIDR };
