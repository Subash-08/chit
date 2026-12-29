/**
 * Demo-mode DB initializer (no external MongoDB connection required).
 * Ensures the in-memory demo store is initialized cleanly.
 */
import { getDemoStore } from './demo-store';

export async function connectDB(): Promise<void> {
  getDemoStore();
}
