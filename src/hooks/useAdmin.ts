import { useApiData } from '@/hooks/useApiData';
import {
  getUsers,
  getWebhooks,
  getConnectionProfiles,
  getBatchSchedules,
  getTeamMembers,
} from '@/services/adminService';
import type { User, Webhook, ConnectionProfile, BatchSchedule, TeamMember } from '@/types/types';

export function useUsers() {
  return useApiData<User[]>(getUsers, []);
}

export function useWebhooks() {
  return useApiData<Webhook[]>(getWebhooks, []);
}

export function useConnectionProfiles() {
  return useApiData<ConnectionProfile[]>(getConnectionProfiles, []);
}

export function useBatchSchedules() {
  return useApiData<BatchSchedule[]>(getBatchSchedules, []);
}

export function useTeamMembers() {
  return useApiData<TeamMember[]>(getTeamMembers, []);
}
