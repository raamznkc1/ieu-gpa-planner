// Adlı simülasyon senaryoları: giriş yapanlarda sunucuda, misafirde sekme oturumunda (sessionStorage).
import { api } from './api';
import type { SavedScenario } from './types';

export interface ScenarioStore {
  list: () => Promise<SavedScenario[]>;
  save: (name: string, data: string) => Promise<SavedScenario>;
  remove: (id: SavedScenario['id']) => Promise<void>;
}

export const GUEST_SCENARIOS_KEY = 'ieu-gpa-scenarios';
export const MAX_GUEST_SCENARIOS = 20;

function read(): SavedScenario[] {
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(GUEST_SCENARIOS_KEY) ?? '[]');
    return Array.isArray(raw) ? (raw as SavedScenario[]) : [];
  } catch {
    return [];
  }
}

function write(list: SavedScenario[]) {
  try {
    sessionStorage.setItem(GUEST_SCENARIOS_KEY, JSON.stringify(list));
  } catch {
    // depolama kapalıysa senaryo bu oturumda saklanamaz
  }
}

export const guestScenarios: ScenarioStore = {
  list: async () => read().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  save: async (name, data) => {
    const list = read();
    const now = new Date().toISOString();
    const found = list.find((s) => s.name === name);
    if (found) {
      found.data = data;
      found.updatedAt = now;
      write(list);
      return found;
    }
    if (list.length >= MAX_GUEST_SCENARIOS) throw new Error('limit');
    const created: SavedScenario = { id: `g${Date.now().toString(36)}`, name, data, updatedAt: now };
    write([...list, created]);
    return created;
  },
  remove: async (id) => write(read().filter((s) => s.id !== id)),
};

export const accountScenarios: ScenarioStore = {
  list: api.listScenarios,
  save: api.saveScenario,
  remove: (id) => api.deleteScenario(id),
};
