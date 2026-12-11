import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Analysis, Product, RoomInput } from './rules';

const initial: RoomInput = { photo: '', room: 'Гостиная', budget: 300000, style: 'Скандинавский', customStyle: '', categories: ['Диван', 'Свет', 'Декор'], length: null, width: null, area: null, updateScope: 'Дополнить интерьер', city: 'Алматы', adjustment: '' };
export type ChatMessage = { role: 'user' | 'assistant'; text: string; photo?: boolean };
export type SavedPalette = { name: string; colors: string[] };
export type Estimate = { area: number; works: string[]; total: number } | null;
export type Project = { id: string; name: string; updatedAt: string; input: RoomInput; analysis: Analysis | null; palette: string | null; selectedBundle: number | null; estimate: Estimate; visuals: string[]; chat: ChatMessage[]; palettes: SavedPalette[]; items: Product[] };
const STORAGE = 'silent-interior-project';
const PROJECTS = 'silent-interior-projects';
const FAVORITES = 'silent-interior-favorites';
const ARTICLES = 'silent-interior-articles';
const newProject = (): Project => ({ id: String(Date.now()), name: 'Новый проект', updatedAt: new Date().toISOString(), input: initial, analysis: null, palette: null, selectedBundle: null, estimate: null, visuals: [], chat: [], palettes: [], items: [] });

// localStorage has ~5 MB; photos and renders are dropped from storage when they do not fit.
function save(key: string, value: unknown, lite?: () => unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { try { if (lite) localStorage.setItem(key, JSON.stringify(lite())); } catch { /* storage full */ } }
}
const strip = (p: Project): Project => ({ ...p, input: { ...p.input, photo: '' }, visuals: [] });

type Ctx = {
  project: Project; update: (patch: Partial<Project>) => void;
  input: RoomInput; setInput: React.Dispatch<React.SetStateAction<RoomInput>>;
  analysis: Analysis | null; setAnalysis: (a: Analysis | null) => void;
  projects: Project[]; saveProject: (name?: string) => void; openProject: (id: string) => void; deleteProject: (id: string) => void; startNew: () => void;
  favorites: Product[]; toggleFavorite: (p: Product) => void;
  toggleItem: (p: Product) => void;
  savedArticles: string[]; toggleArticle: (slug: string) => void;
};
const InteriorContext = createContext<Ctx | null>(null);

export function InteriorProvider({ children }: { children: ReactNode }) {
  const [project, setProject] = useState<Project>(newProject);
  const [projects, setProjects] = useState<Project[]>([]);
  const [favorites, setFavorites] = useState<Product[]>([]);
  const [savedArticles, setSavedArticles] = useState<string[]>([]);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const p = localStorage.getItem(STORAGE); if (p) setProject({ ...newProject(), ...JSON.parse(p) });
      setProjects(JSON.parse(localStorage.getItem(PROJECTS) || '[]'));
      setFavorites(JSON.parse(localStorage.getItem(FAVORITES) || '[]'));
      setSavedArticles(JSON.parse(localStorage.getItem(ARTICLES) || '[]'));
    } catch { /* corrupted storage */ }
    loaded.current = true;
  }, []);
  useEffect(() => { if (loaded.current) save(STORAGE, project, () => strip(project)); }, [project]);
  useEffect(() => { if (loaded.current) save(PROJECTS, projects, () => projects.map(strip)); }, [projects]);
  useEffect(() => { if (loaded.current) save(FAVORITES, favorites); }, [favorites]);
  useEffect(() => { if (loaded.current) save(ARTICLES, savedArticles); }, [savedArticles]);

  const update = useCallback((patch: Partial<Project>) => setProject(p => ({ ...p, ...patch, updatedAt: new Date().toISOString() })), []);
  const setInput: Ctx['setInput'] = useCallback(action => setProject(p => ({ ...p, input: typeof action === 'function' ? action(p.input) : action })), []);
  const setAnalysis = useCallback((analysis: Analysis | null) => setProject(p => ({ ...p, analysis })), []);
  const saveProject = (name?: string) => setProject(p => {
    const saved = { ...p, name: name?.trim() || (p.name === 'Новый проект' ? `${p.input.room} · ${p.input.city}` : p.name), updatedAt: new Date().toISOString() };
    setProjects(list => [saved, ...list.filter(x => x.id !== saved.id)]);
    return saved;
  });
  const value: Ctx = {
    project, update, input: project.input, setInput, analysis: project.analysis, setAnalysis,
    projects, saveProject,
    openProject: id => { const p = projects.find(x => x.id === id); if (p) setProject({ ...newProject(), ...p }); },
    deleteProject: id => setProjects(list => list.filter(p => p.id !== id)),
    startNew: () => setProject(newProject()),
    favorites, toggleFavorite: p => setFavorites(list => list.some(x => x.id === p.id) ? list.filter(x => x.id !== p.id) : [p, ...list]),
    toggleItem: p => setProject(pr => ({ ...pr, updatedAt: new Date().toISOString(), items: pr.items.some(x => x.id === p.id) ? pr.items.filter(x => x.id !== p.id) : [p, ...pr.items] })),
    savedArticles, toggleArticle: slug => setSavedArticles(list => list.includes(slug) ? list.filter(s => s !== slug) : [slug, ...list]),
  };
  return <InteriorContext.Provider value={value}>{children}</InteriorContext.Provider>;
}
export function useInterior() {
  const context = useContext(InteriorContext);
  if (!context) throw new Error('InteriorProvider required');
  return context;
}
