import React from 'react';
import { RefreshCw } from 'lucide-react';
import '../../styles/dashboard.css';

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  style?: React.CSSProperties;
  className?: string;
}

export function Skeleton({ width, height, borderRadius = '8px', style, className }: SkeletonProps) {
  return (
    <div
      className={`skeleton-loader ${className || ''}`}
      style={{
        width: width || '100%',
        height: height || '20px',
        borderRadius,
        ...style
      }}
    />
  );
}

interface CloudReconnectStateProps {
  message?: string;
  onRetry?: () => void;
}

export function CloudReconnectState({ message, onRetry }: CloudReconnectStateProps) {
  return (
    <div
      style={{
        padding: '16px 18px',
        background: 'linear-gradient(135deg, #FDF9F1 0%, #F7EFE1 100%)',
        border: '1px solid #E5D4B3',
        borderRadius: '12px',
        color: '#5C1217',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', fontWeight: 600 }}>
        <RefreshCw size={16} color="#B8860B" className="animate-spin" />
        <span>{message || 'Connecting to cloud server. Your data will load automatically...'}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          style={{
            padding: '6px 14px',
            borderRadius: '8px',
            border: '1px solid #5C1217',
            background: '#5C1217',
            color: '#FAF3D6',
            fontSize: '12.5px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Retry
        </button>
      )}
    </div>
  );
}
