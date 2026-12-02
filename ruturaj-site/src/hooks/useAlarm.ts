import { useSyncExternalStore } from 'react';
import { alarmStatus, subscribeAlarm, type AlarmStatus } from '@/lib/alarm-controller';

/** Bedside mode on this device: off, armed, ringing or solved. */
export function useAlarm(): AlarmStatus {
  return useSyncExternalStore(subscribeAlarm, alarmStatus, alarmStatus);
}
