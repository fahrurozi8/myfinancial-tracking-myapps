import React from 'react';

const GlassPanel = ({ children, className = '', title, actions, ...props }) => {
    return (
        <div className={`glass-panel ${className}`} {...props}>
            {(title || actions) && (
                <div className="glass-panel-header">
                    {title && <h3 className="glass-panel-title">{title}</h3>}
                    {actions && <div className="glass-panel-actions">{actions}</div>}
                </div>
            )}
            <div className="glass-panel-content">
                {children}
            </div>
        </div>
    );
};

export default GlassPanel;
