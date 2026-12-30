import type { DeviceBindingView, Student } from '@/types';

/**
 * Mock student accounts and device bindings removed.
 * Live accounts are stored in Firebase (`students`, `deviceBindings`, `studentAuth`).
 */
export const mockStudents: Student[] = [];
export const mockDeviceBindings: DeviceBindingView[] = [];
