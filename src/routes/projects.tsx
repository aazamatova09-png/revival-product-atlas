import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInterior } from '@/features/interior/context';
import { formatMoney } from '@/features/interior/rules';
import { pageHead, PageIntro } from '@/features/interior/shell';

export const Route = createFileRoute('/projects')({ head: () => pageHead('Мои проекты', 'Сохранённые дизайн-проекты: комнаты, комплекты, сметы и визуализации.'), component: Projects });
function Projects() {
  const { projects, openProject, deleteProject, startNew, project } = useInterior();
  const navigate = useNavigate();
  return <main className="container studio-page"><PageIntro eyebrow="Личное пространство" title="Мои проекты" subtitle="Проекты хранятся в этом браузере." />
    <div className="mb-6 flex justify-center"><Button variant="compare" onClick={() => { startNew(); void navigate({ to: '/match' }); }}><Plus />Новый проект</Button></div>
    {!projects.length ? <p className="text-center text-sm text-muted-foreground">Пока нет сохранённых проектов. Нажмите «Сохранить проект» под комплектом в <Link to="/match" className="text-link">подборе интерьера</Link>.</p> :
    <div className="tool-grid">{projects.map(p => { const b = p.selectedBundle != null ? p.analysis?.bundles[p.selectedBundle] : undefined; return <article key={p.id} className="panel">{p.input.photo && <img src={p.input.photo} alt="" className="mb-3 h-36 w-full rounded-lg object-cover" />}<h3 className="text-xl">{p.name}</h3><p className="mt-1 text-xs text-muted-foreground">{p.input.room} · {p.input.city} · {new Date(p.updatedAt).toLocaleDateString('ru-RU')}</p>{b && <p className="mt-2 text-sm">{b.title}: {formatMoney(b.total)}</p>}{p.estimate && <p className="text-sm">Смета: {formatMoney(p.estimate.total)}</p>}
      <div className="mt-4 flex gap-2"><Button size="sm" variant={project.id === p.id ? 'compare' : 'choice'} className="flex-1" onClick={() => { openProject(p.id); void navigate({ to: p.analysis ? '/selection' : '/match' }); }}>Открыть</Button><Button size="sm" variant="choice" aria-label="Удалить" onClick={() => deleteProject(p.id)}><Trash2 /></Button></div></article>; })}</div>}
  </main>;
}
