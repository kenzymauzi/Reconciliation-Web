import { useApiData } from '@/hooks/useApiData';
import { getChartData, getMultipleChartData } from '@/services/chartDataService';

export function useChartData<T = unknown>(key: string) {
  return useApiData<T | null>(
    () => getChartData<T>(key),
    null,
    [key],
  );
}

export function useMultipleChartData<T extends Record<string, unknown>>(keys: string[]) {
  return useApiData<T>(
    () => getMultipleChartData<T>(keys),
    {} as T,
    // stringify to stabilise dep comparison across renders
    [keys.join(',')],
  );
}
