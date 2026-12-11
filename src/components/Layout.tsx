import { NavLink, Outlet, Link } from 'react-router-dom';

const I = {
  lab: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3" /></svg>,
  note: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h12l4 4v12H4z" /><path d="M8 12h8M8 16h5" /></svg>,
  make: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="18" r="2.5" /><circle cx="12" cy="6" r="2.5" /><path d="M7.5 16 11 8M16.5 16 13 8M8.5 18h7" /></svg>,
  game: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="2" y="7" width="20" height="11" rx="5" /><path d="M7 10.5v4M5 12.5h4" /><circle cx="15.5" cy="11.5" r="1" fill="currentColor" /><circle cx="17.5" cy="14" r="1" fill="currentColor" /></svg>,
  parent: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>,
};
const LINKS = [{ to: '/', label: '연구소', icon: I.lab, end: true }, { to: '/games', label: '게임', icon: I.game }, { to: '/notes', label: '탐구 노트', icon: I.note }, { to: '/maker', label: '문제 만들기', icon: I.make }, { to: '/parent', label: '보호자', icon: I.parent }];

export function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="9" fill="#4f46e5" /><path d="M9 22 16 9 23 22Z" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="9" cy="22" r="3.6" fill="#2dd4bf" /><circle cx="23" cy="22" r="3.6" fill="#ffb224" /><circle cx="16" cy="9" r="3.6" fill="#fff" /></svg>
  );
}

export function Layout() {
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand"><Logo /><span>Discrete Lab<small>30일 이산수학 탐구</small></span></Link>
          <nav className="nav" aria-label="주 메뉴">{LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>)}</nav>
        </div>
      </header>
      <main className="main"><Outlet /></main>
      <nav className="bottom-nav" aria-label="하단 메뉴">{LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end}>{l.icon}<span>{l.label}</span></NavLink>)}</nav>
    </>
  );
}
