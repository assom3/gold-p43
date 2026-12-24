import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { Lookup, Setting } from './types';

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get<Setting>('/settings'),
    staleTime: 5 * 60_000,
  }).data;
}

export function useLookup(kind: 'KARAT' | 'PAYMENT_METHOD') {
  return useQuery({
    queryKey: ['lookups', kind],
    queryFn: () => api.get<Lookup[]>(`/lookups?kind=${kind}`),
    staleTime: 5 * 60_000,
  }).data;
}
