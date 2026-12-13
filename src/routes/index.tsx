import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowRight, Lightbulb, PenTool, ClipboardList, Hammer, Sofa } from 'lucide-react';
import { Button } from '@/components/ui/button';
import room from '@/assets/japandi-living-room.png.asset.json';
import { pageHead, studioTools } from '@/features/interior/shell';
import { articles } from '@/features/studio/journal';

export const Route = createFileRoute('/')({
  head: () => pageHead('ИИ-студия дизайна интерьера', 'Создайте пространство, в котором хорошо: подбор мебели, визуализация, палитры и расчёт ремонта в Казахстане.'),
  component: Home,
});
const stages = [
  { title: 'Inspire', text: 'Журнал, палитры и каталог для поиска своего настроения.', icon: Lightbulb },
  { title: 'Create', text: 'Подбор мебели по фото и ИИ-визуализация комнаты.', icon: PenTool },
  { title: 'Plan', text: 'Смета ремонта и комплекты в рамках бюджета.', icon: ClipboardList },
  { title: 'Realize', text: 'Ссылки на магазины и консультация дизайнера.', icon: Hammer },
];
const toolText: Record<string, string> = { '/match': 'Комплекты мебели из реального каталога под ваш бюджет.', '/vision': 'Новый облик вашей комнаты по фотографии.', '/assistant': 'Ответы на вопросы о стиле, свете и планировке.', '/palette': 'Готовые сочетания цветов для стен и текстиля.', '/budget': 'Ориентировочная стоимость работ и мебели.' };
function Home() {
  const [photoFailed, setPhotoFailed] = useState(false);
  return <main>
    <section className="container home-hero"><div className="hero-copy"><p className="eyebrow">Inspire · Create · Plan · Realize</p><h1>Создайте пространство,<span>в котором хорошо</span></h1><p className="hero-subtitle">INSPIRE · CREATE · PLAN · REALIZE — Ваша персональная ИИ-студия архитектуры и дизайна интерьера</p><div className="hero-action"><Button asChild variant="hero" size="lg"><Link to="/match">Создать дизайн-проект <ArrowRight size={18} /></Link></Button></div></div><div className="hero-visual">{photoFailed ? <div className="hero-photo hero-photo-fallback" role="img" aria-label="Изображение гостиной временно недоступно"><Sofa size={64} strokeWidth={1} aria-hidden="true" /><span>Пространство для спокойствия</span><p>Фото интерьера временно недоступно</p></div> : <img className="hero-photo" src={room.url} alt="Светлая гостиная Japandi с бежевым диваном и тёплым светом из окна" width={1024} height={1024} fetchPriority="high" ref={image => { if (image?.complete && image.naturalWidth === 0) setPhotoFailed(true); }} onError={() => setPhotoFailed(true)} />}</div></section>
    <section className="container process-section"><div className="section-heading"><h2>Четыре этапа</h2><p>От идеи — к готовому дому.</p></div><div className="tool-grid">{stages.map(({ title, text, icon: Icon }, i) => <article key={title} className="process-card"><div className="process-top"><span className="process-number">0{i + 1}</span><span className="icon-tile"><Icon size={19} strokeWidth={1.5} /></span></div><h3>{title}</h3><p>{text}</p></article>)}</div></section>
    <section className="container process-section"><div className="section-heading"><h2>Инструменты студии</h2></div><div className="tool-grid">{studioTools.map(({ title, url, icon: Icon }) => <Link key={url} to={url} className="tool-card"><span className="icon-tile"><Icon size={19} strokeWidth={1.5} /></span><h3>{title}</h3><p>{toolText[url]}</p></Link>)}</div></section>
    <section className="container process-section"><div className="section-heading"><h2>Журнал</h2><Link to="/journal" className="text-sm text-link">Все статьи</Link></div><div className="tool-grid">{articles.slice(0, 3).map(a => <Link key={a.slug} to="/journal/$slug" params={{ slug: a.slug }} className="tool-card"><h3>{a.title}</h3><p>{a.lead}</p></Link>)}</div></section>
    <section className="container process-section"><div className="panel flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between"><div><h2 className="text-2xl text-primary">Оставить заявку</h2><p className="mt-2 text-sm text-muted-foreground">Расскажите о своём проекте — мы свяжемся с вами.</p></div><Button asChild variant="compare" size="lg"><Link to="/consultation">Оставить заявку <ArrowRight /></Link></Button></div></section>
  </main>;
}
