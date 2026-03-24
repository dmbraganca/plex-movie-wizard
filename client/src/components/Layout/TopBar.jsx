import React from 'react';
import { useLocation } from 'react-router-dom';

const TITLES = {
  '/': 'Search Movies',
  '/queue': 'Download Queue',
  '/settings': 'Settings',
};

export default function TopBar() {
  const { pathname } = useLocation();
  return (
    <header className="topbar">
      <h1 className="page-title">{TITLES[pathname] || 'Plex Movie Wizard'}</h1>
    </header>
  );
}
