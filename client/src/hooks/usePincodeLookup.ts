import { useEffect, useRef, useState } from 'react';
import { api } from '../api/axiosClient';

export interface PincodeLookupData {
  pincode: string;
  city: string;
  district: string;
  state: string;
  stateCode: string | null;
  country: 'India';
  areas: string[];
}

export function usePincodeLookup(
  pincode: string,
  options: {
    enabled?: boolean;
    onResolved: (data: PincodeLookupData) => void;
  },
) {
  const { enabled = true, onResolved } = options;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolvedPin, setResolvedPin] = useState<PincodeLookupData | null>(null);
  const lastFetchedRef = useRef<string>('');
  const requestSeqRef = useRef(0);
  const onResolvedRef = useRef(onResolved);
  onResolvedRef.current = onResolved;

  useEffect(() => {
    if (!enabled) return;
    const cleanPin = pincode.replace(/\D/g, '').slice(0, 6);

    if (cleanPin.length < 6) {
      setLoading(false);
      setError(null);
      if (cleanPin.length === 0) {
        lastFetchedRef.current = '';
        setResolvedPin(null);
      }
      return;
    }

    if (cleanPin === lastFetchedRef.current) return;

    const seq = ++requestSeqRef.current;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<PincodeLookupData>(`/locations/pincode/${cleanPin}`);
        if (seq !== requestSeqRef.current) return;
        lastFetchedRef.current = cleanPin;
        setResolvedPin(res.data);
        onResolvedRef.current(res.data);
      } catch (err: any) {
        if (seq !== requestSeqRef.current) return;
        setResolvedPin(null);
        setError(err?.message || `Could not find details for PIN ${cleanPin}.`);
      } finally {
        if (seq === requestSeqRef.current) setLoading(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [pincode, enabled]);

  return { loading, error, resolvedPin };
}
