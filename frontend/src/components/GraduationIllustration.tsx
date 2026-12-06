/** Selamlamanın yanındaki süs: üst üste kitaplar ve üzerinde kep (düz renkli, sade SVG). */
export function GraduationIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 150" aria-hidden="true" className={className}>
      {/* gölge */}
      <ellipse cx="110" cy="138" rx="86" ry="7" className="fill-slate-900/10 dark:fill-black/30" />
      {/* alttaki kitap */}
      <rect x="34" y="104" width="150" height="26" rx="4" className="fill-slate-800 dark:fill-slate-700" />
      <rect x="40" y="110" width="138" height="3" rx="1.5" className="fill-slate-600 dark:fill-slate-500" />
      <rect x="40" y="119" width="138" height="3" rx="1.5" className="fill-slate-600 dark:fill-slate-500" />
      {/* ortadaki kitap */}
      <rect x="44" y="82" width="132" height="24" rx="4" className="fill-orange-500" />
      <rect x="50" y="88" width="120" height="3" rx="1.5" className="fill-orange-300" />
      <rect x="152" y="82" width="8" height="24" className="fill-orange-600" />
      {/* üstteki kitap */}
      <rect x="54" y="62" width="112" height="22" rx="4" className="fill-amber-300" />
      <rect x="60" y="68" width="100" height="3" rx="1.5" className="fill-amber-100" />
      {/* kep: başlık ve tepe tahtası */}
      <path d="M78 50v12c0 6 14 10 32 10s32-4 32-10V50" className="fill-slate-900 dark:fill-slate-950" />
      <path d="M110 18 176 42 110 66 44 42Z" className="fill-slate-900 dark:fill-slate-950" />
      <path d="M110 18 176 42 110 66 44 42Z" fill="none" strokeWidth="2" className="stroke-slate-700" />
      {/* püskül */}
      <path d="M110 42 166 46v26" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-orange-500" />
      <circle cx="166" cy="76" r="5" className="fill-orange-500" />
      <circle cx="110" cy="42" r="4" className="fill-orange-500" />
      {/* küçük süsler */}
      <circle cx="26" cy="40" r="4" className="fill-amber-400" />
      <circle cx="200" cy="96" r="3.5" className="fill-sky-400" />
      <path d="m24 78 6 6m0-6-6 6" strokeWidth="2.5" strokeLinecap="round" className="stroke-orange-400" />
    </svg>
  );
}
