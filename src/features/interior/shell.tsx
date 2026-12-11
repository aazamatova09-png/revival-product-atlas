import { Link, useLocation } from '@tanstack/react-router';
import { ArrowUpRight, MapPin, Sofa, Check, Home, Wand2, MessageCircle, Palette, Calculator, LayoutGrid, BookOpen, FolderOpen, Heart, Send, User, Sparkles } from 'lucide-react';
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import logo from '@/assets/logo_header.png.asset.json';
import { useInterior } from './context';

const sections = [
  { label: 'Студия дизайна', items: [
    { title: 'Подбор интерьера', url: '/match', icon: Sofa }, { title: 'ИИ-визуализация', url: '/vision', icon: Wand2 },
    { title: 'ИИ-дизайнер', url: '/assistant', icon: MessageCircle }, { title: 'Цветовые палитры', url: '/palette', icon: Palette },
    { title: 'Калькулятор ремонта', url: '/budget', icon: Calculator }] },
  { label: 'Вдохновение', items: [{ title: 'Каталог', url: '/catalog', icon: LayoutGrid }, { title: 'Журнал', url: '/journal', icon: BookOpen }] },
  { label: 'Личное пространство', items: [
    { title: 'Мои проекты', url: '/projects', icon: FolderOpen }, { title: 'Избранное', url: '/favorites', icon: Heart },
    { title: 'Оставить заявку', url: '/consultation', icon: Send }] },
] as const;
export const studioTools = sections[0].items;

export function AppSidebar() {
  const { setOpenMobile } = useSidebar();
  const path = useLocation({ select: l => l.pathname });
  const item = (title: string, url: string, Icon: typeof Home) => <SidebarMenuItem key={url}><SidebarMenuButton asChild isActive={path === url || (url === '/match' && ['/selection', '/compare'].includes(path))} tooltip={title} className="data-[active=true]:bg-mint data-[active=true]:text-primary"><Link to={url} onClick={() => setOpenMobile(false)}><Icon /><span>{title}</span></Link></SidebarMenuButton></SidebarMenuItem>;
  return <Sidebar collapsible="icon">
    <SidebarHeader><Link to="/" onClick={() => setOpenMobile(false)} className="sidebar-logo" aria-label="Silent Interior — главная"><img src={logo.url} alt="Silent Interior" /></Link></SidebarHeader>
    <SidebarContent>
      <SidebarGroup><SidebarMenu>{item('Главная', '/', Home)}</SidebarMenu></SidebarGroup>
      {sections.map(s => <SidebarGroup key={s.label}><SidebarGroupLabel>{s.label}</SidebarGroupLabel><SidebarGroupContent><SidebarMenu>{s.items.map(i => item(i.title, i.url, i.icon))}</SidebarMenu></SidebarGroupContent></SidebarGroup>)}
    </SidebarContent>
    <SidebarFooter><SidebarMenu><SidebarMenuItem><SidebarMenuButton size="lg" tooltip="Гость"><span className="avatar-dot"><User size={16} /></span><span className="flex flex-col leading-tight"><strong className="text-xs font-semibold">Гость</strong><small className="text-[11px] text-muted-foreground">Войти в аккаунт</small></span></SidebarMenuButton></SidebarMenuItem></SidebarMenu></SidebarFooter>
  </Sidebar>;
}
export function TopBar() {
  const { project, input } = useInterior();
  return <header className="topbar"><SidebarTrigger aria-label="Меню" /><div className="topbar-project"><small>Текущий проект</small><strong>{project.name}</strong></div><span className="header-city"><MapPin size={15} />{input.city}</span></header>;
}
export function AssistantFab() {
  const path = useLocation({ select: l => l.pathname });
  if (path === '/assistant') return null;
  return <Link to="/assistant" className="assistant-fab" aria-label="Спросить ИИ-дизайнера" title="Silent Assistant"><Sparkles size={22} /></Link>;
}
export function Footer() {
  return <footer className="site-footer container"><span><Sofa size={16} /> Silent Interior</span><span>Меньше шума. Больше вашего стиля.</span><Link to="/consultation">Оставить заявку <ArrowUpRight size={14} /></Link></footer>;
}
export function Progress({ step }: { step: number }) {
  const labels = ['Фото и бюджет', 'Подборка', 'Сравнение'];
  return <div className="progress-bar" aria-label={`Шаг ${step} из 3`}>{labels.map((label, i) => <div key={label} className={`progress-step ${step === i + 1 ? 'current' : ''} ${step > i + 1 ? 'complete' : ''}`}><span>{step > i + 1 ? <Check size={14} /> : `0${i + 1}`}</span><p>{label}</p>{i < 2 && <div className="progress-line" />}</div>)}</div>;
}
export function PageIntro({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return <div className="page-intro"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{subtitle && <p className="intro-subtitle">{subtitle}</p>}</div>;
}
export function EmptySession() {
  const { pathname } = useLocation();
  return <section className="container empty-session"><Sofa size={44} /><h1>{pathname === '/compare' ? 'Сначала создадим подборку' : 'Начнём с вашей комнаты'}</h1><p>Добавьте фотографию и ваши пожелания.</p><Link to="/match" className="primary-link">Загрузить фото <ArrowUpRight size={18} /></Link></section>;
}
export const pageHead = (title: string, description: string) => ({ meta: [{ title: `${title} — Silent Interior` }, { name: 'description', content: description }, { property: 'og:title', content: `${title} — Silent Interior` }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] });
