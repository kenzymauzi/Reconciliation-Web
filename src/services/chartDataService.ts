/**
 * chartDataService — fetch pre-computed analytics series from chart_data table
 */
import { supabase } from '@/services/supabase-client';

export async function getChartData<T = unknown>(key: string): Promise<T | null> {
  const { data, error } = await supabase
    .from('chart_data')
    .select('data')
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  return (data?.data as T) ?? null;
}

export async function getMultipleChartData<T extends Record<string, unknown>>(
  keys: string[],
): Promise<T> {
  const { data, error } = await supabase
    .from('chart_data')
    .select('key, data')
    .in('key', keys)
    .limit(keys.length);
  if (error) throw error;
  const result = {} as T;
  for (const row of (Array.isArray(data) ? data : [])) {
    (result as Record<string, unknown>)[(row as { key: string }).key] = (row as { data: unknown }).data;
  }
  return result;
}
