import { DEFAULT_PRICING } from '../engine/woodCalculator';

/**
 * Local PWA Storage Service (localStorage)
 * Designed with a clean repository interface so Firebase/Firestore can be plugged in later
 * without changing any UI component code.
 */

const PROJECTS_KEY = 'atelier_carpinteria_projects_v1';
const STUDIO_META_KEY = 'atelier_carpinteria_meta_v1';
const PRICING_KEY = 'atelier_carpinteria_pricing_v1';

const DEFAULT_META = {
  workshopName: 'Atelier Demeter',
  clientName: 'Cliente Muestra',
  projectCode: 'DM-001',
  workshopContact: 'WhatsApp / Teléfono del taller',
};

export function loadStudioMeta() {
  try {
    const raw = localStorage.getItem(STUDIO_META_KEY);
    if (!raw) return { ...DEFAULT_META };
    const parsed = JSON.parse(raw);
    // Seamlessly migrate previous default name to Atelier Demeter
    if (!parsed.workshopName || parsed.workshopName === 'Atelier Carpintería') {
      parsed.workshopName = 'Atelier Demeter';
    }
    return { ...DEFAULT_META, ...parsed };
  } catch {
    return { ...DEFAULT_META };
  }
}

export function saveStudioMeta(meta) {
  try {
    localStorage.setItem(STUDIO_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadPricingConfig() {
  try {
    const raw = localStorage.getItem(PRICING_KEY);
    if (!raw) return { ...DEFAULT_PRICING };
    return { ...DEFAULT_PRICING, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PRICING };
  }
}

export function savePricingConfig(pricing) {
  try {
    localStorage.setItem(PRICING_KEY, JSON.stringify(pricing));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function listSavedProjects() {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProject({ id, name, clientName, config }) {
  const list = listSavedProjects();
  const now = new Date().toISOString();
  const projectId = id || `prj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const entry = {
    id: projectId,
    name: name || config.name || 'Mueble sin título',
    clientName: clientName || '',
    updatedAt: now,
    config,
  };

  const idx = list.findIndex((p) => p.id === projectId);
  if (idx >= 0) {
    list[idx] = entry;
  } else {
    list.unshift(entry);
  }

  localStorage.setItem(PROJECTS_KEY, JSON.stringify(list));
  return entry;
}

export function deleteSavedProject(id) {
  const list = listSavedProjects().filter((p) => p.id !== id);
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(list));
  return list;
}

export function downloadProjectJson(config, meta) {
  const payload = {
    app: 'atelier-demeter-pwa',
    version: 3,
    exportedAt: new Date().toISOString(),
    meta,
    config,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (config.name || 'mueble').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `${slug}.demeter.json`;
  a.click();
  URL.revokeObjectURL(url);
}
