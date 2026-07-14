import React from 'react';
import { AlertCircle, CheckCircle2, TrendingUp } from 'lucide-react';
import { formatIDR } from './WalletCard';

const BudgetAlert = ({ budget }) => {
    const { limit_amount, current_spend, category_name, category_color } = budget;
    
    const percentage = Math.min(Math.round((current_spend / limit_amount) * 100), 200); // limit visual percentage at 200%
    const isOver = current_spend > limit_amount;
    const isClose = current_spend >= limit_amount * 0.8 && !isOver;

    let statusClass = 'normal';
    let StatusIcon = CheckCircle2;
    if (isOver) {
        statusClass = 'danger';
        StatusIcon = AlertCircle;
    } else if (isClose) {
        statusClass = 'warning';
        StatusIcon = TrendingUp;
    }

    const remaining = limit_amount - current_spend;

    return (
        <div className={`budget-alert-item ${statusClass}`}>
            <div className="budget-alert-header">
                <div className="budget-alert-cat-info">
                    <span 
                        className="budget-cat-indicator" 
                        style={{ backgroundColor: category_color || '#9CA3AF' }}
                    ></span>
                    <span className="budget-cat-name">{category_name}</span>
                </div>
                <div className="budget-alert-status">
                    <StatusIcon size={16} className="status-icon" />
                    <span>{percentage}%</span>
                </div>
            </div>

            <div className="budget-progress-container">
                <div 
                    className={`budget-progress-bar ${statusClass}`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                ></div>
            </div>

            <div className="budget-alert-details">
                <div className="budget-detail-col">
                    <span className="detail-label">Terpakai</span>
                    <span className="detail-value">{formatIDR(current_spend)}</span>
                </div>
                <div className="budget-detail-col text-right">
                    <span className="detail-label">Batas Limit</span>
                    <span className="detail-value">{formatIDR(limit_amount)}</span>
                </div>
            </div>

            <div className="budget-alert-footer">
                {isOver ? (
                    <span className="budget-alert-text danger-text">
                        Over budget sebesar {formatIDR(Math.abs(remaining))}!
                    </span>
                ) : (
                    <span className="budget-alert-text safe-text">
                        Sisa limit: {formatIDR(remaining)}
                    </span>
                )}
            </div>
        </div>
    );
};

export default BudgetAlert;
