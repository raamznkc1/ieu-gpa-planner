import type { MouseEvent, ReactNode } from 'react';
import { navigate, ROUTE_PATHS, type Route } from '../routes';

interface Props {
  route: Route;
  /** Sayfadaki bölüm, ör. "donem-3". */
  hash?: string;
  className?: string;
  title?: string;
  /** Geçişten sonra (ör. mobil menüyü kapatmak için). */
  onClick?: () => void;
  children: ReactNode;
}

/** Uygulama içi bağlantı: sol tıkta sayfayı yeniden yüklemeden geçer; Ctrl/orta tık yeni sekmede açar. */
export function RouteLink({ route, hash, className, title, onClick: afterNavigate, children }: Props) {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(route, hash);
    afterNavigate?.();
  }
  return (
    <a href={ROUTE_PATHS[route] + (hash ? `#${hash}` : '')} onClick={onClick} className={className} title={title}>
      {children}
    </a>
  );
}
