import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { AppointmentRecord, ClientRecord, ReminderRecord } from '@shared/domain/types';

function clientsFilePath(): string {
  return path.join(app.getPath('userData'), 'clients.json');
}

function remindersFilePath(): string {
  return path.join(app.getPath('userData'), 'reminders.json');
}

function appointmentsFilePath(): string {
  return path.join(app.getPath('userData'), 'appointments.json');
}

function readJsonArray<T>(filePath: string): T[] {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJsonArray(filePath: string, data: unknown[]): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export function listClients(): ClientRecord[] {
  return readJsonArray<ClientRecord>(clientsFilePath());
}

export type ClientInput = Omit<ClientRecord, 'id' | 'createdAt'> & { id?: string };

export function saveClient(input: ClientInput): ClientRecord {
  const clients = listClients();
  if (input.id) {
    const idx = clients.findIndex((c) => c.id === input.id);
    if (idx >= 0) {
      const updated: ClientRecord = { ...clients[idx], ...input, id: clients[idx].id };
      clients[idx] = updated;
      writeJsonArray(clientsFilePath(), clients);
      return updated;
    }
  }
  const record: ClientRecord = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  clients.push(record);
  writeJsonArray(clientsFilePath(), clients);
  return record;
}

export function deleteClient(id: string): void {
  writeJsonArray(clientsFilePath(), listClients().filter((c) => c.id !== id));
  // Custom reminders linked only to this client are orphaned but kept — they still show as
  // unlinked "general" reminders rather than silently disappearing.
}

export function listReminders(): ReminderRecord[] {
  return readJsonArray<ReminderRecord>(remindersFilePath());
}

export type ReminderInput = Omit<ReminderRecord, 'id' | 'createdAt'> & { id?: string };

export function saveReminder(input: ReminderInput): ReminderRecord {
  const reminders = listReminders();
  if (input.id) {
    const idx = reminders.findIndex((r) => r.id === input.id);
    if (idx >= 0) {
      const updated: ReminderRecord = { ...reminders[idx], ...input, id: reminders[idx].id };
      reminders[idx] = updated;
      writeJsonArray(remindersFilePath(), reminders);
      return updated;
    }
  }
  const record: ReminderRecord = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  reminders.push(record);
  writeJsonArray(remindersFilePath(), reminders);
  return record;
}

export function deleteReminder(id: string): void {
  writeJsonArray(remindersFilePath(), listReminders().filter((r) => r.id !== id));
}

export function listAppointments(): AppointmentRecord[] {
  return readJsonArray<AppointmentRecord>(appointmentsFilePath());
}

export type AppointmentInput = Omit<AppointmentRecord, 'id' | 'createdAt'> & { id?: string };

export function saveAppointment(input: AppointmentInput): AppointmentRecord {
  const appointments = listAppointments();
  if (input.id) {
    const idx = appointments.findIndex((a) => a.id === input.id);
    if (idx >= 0) {
      const updated: AppointmentRecord = { ...appointments[idx], ...input, id: appointments[idx].id };
      appointments[idx] = updated;
      writeJsonArray(appointmentsFilePath(), appointments);
      return updated;
    }
  }
  const record: AppointmentRecord = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  appointments.push(record);
  writeJsonArray(appointmentsFilePath(), appointments);
  return record;
}

export function deleteAppointment(id: string): void {
  writeJsonArray(appointmentsFilePath(), listAppointments().filter((a) => a.id !== id));
}
