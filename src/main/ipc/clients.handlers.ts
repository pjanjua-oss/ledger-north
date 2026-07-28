import { saveAppointmentSchema, saveClientSchema, saveReminderSchema, snoozeAppointmentSchema } from '@shared/validation/schemas';
import * as registry from '../clientsRegistry';

export function clientsList() {
  return registry.listClients();
}

export function clientsSave(input: unknown) {
  const payload = saveClientSchema.parse(input);
  return registry.saveClient(payload);
}

export function clientsDelete(id: string) {
  registry.deleteClient(id);
  return { deleted: true } as const;
}

export function remindersList() {
  return registry.listReminders();
}

export function remindersSave(input: unknown) {
  const payload = saveReminderSchema.parse(input);
  return registry.saveReminder(payload);
}

export function remindersDelete(id: string) {
  registry.deleteReminder(id);
  return { deleted: true } as const;
}

export function appointmentsList() {
  return registry.listAppointments();
}

export function appointmentsSave(input: unknown) {
  const payload = saveAppointmentSchema.parse(input);
  return registry.saveAppointment(payload);
}

export function appointmentsDelete(id: string) {
  registry.deleteAppointment(id);
  return { deleted: true } as const;
}

/** Snoozing only ever touches snoozedUntil — never the appointment's own date/time/urgency —
 * so re-snoozing repeatedly can't accidentally drift other fields. */
export function appointmentsSnooze(input: unknown) {
  const { id, snoozedUntil } = snoozeAppointmentSchema.parse(input);
  const appointments = registry.listAppointments();
  const existing = appointments.find((a) => a.id === id);
  if (!existing) throw new Error(`Appointment ${id} not found.`);
  return registry.saveAppointment({ ...existing, snoozedUntil });
}
