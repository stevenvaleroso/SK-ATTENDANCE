import { useEffect, useRef } from 'react';

export function useNfcScanner({ onScan, enabled = true, minLength = 4 }) {
  const bufferRef = useRef('');
  const lastKeyTimeRef = useRef(0);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const now = Date.now();
      if (now - lastKeyTimeRef.current > 100) {
        bufferRef.current = '';
      }
      lastKeyTimeRef.current = now;

      if (e.key === 'Enter') {
        const scannedUid = bufferRef.current.trim();
        bufferRef.current = '';
        if (scannedUid.length >= minLength) {
          e.preventDefault();
          onScan(scannedUid.toUpperCase());
        }
        return;
      }

      if (/^[a-zA-Z0-9]$/.test(e.key)) {
        bufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onScan, enabled, minLength]);
}