import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { usePlanData } from "../planData";
import { navigate, ROUTE_TITLES, type Route } from "../routes";
import type { PlanCourse } from "../types";
import { Icon } from "./icons";

const PAGES: Route[] = [
  "overview",
  "semesters",
  "target",
  "simulation",
  "graduation",
  "transcript",
  "settings",
  "profile",
];
const MAX_COURSES = 8;

/** Büyük/küçük harf, Türkçe karakter ve boşluk farkını yok sayar: "ce221" → "CE 221" ile eşleşir. */
export function normalize(text: string): string {
  return text
    .toLocaleLowerCase("tr")
    .replace(/[ıi̇]/g, "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "");
}

type Result =
  | { kind: "page"; key: string; route: Route; label: string }
  | { kind: "course"; key: string; course: PlanCourse };

export function searchResults(
  query: string,
  courses: PlanCourse[],
  pages: Route[],
): Result[] {
  const q = normalize(query);
  const pageHits = pages
    .filter((r) => !q || normalize(ROUTE_TITLES[r]).includes(q))
    .map((route): Result => ({
      kind: "page",
      key: `page-${route}`,
      route,
      label: ROUTE_TITLES[route],
    }));
  if (!q) return pageHits;
  // Aynı kodun tekrarları ayrı ayrı listelenir (farklı dönemler)
  const courseHits = courses
    .filter(
      (c) =>
        normalize(c.courseCode).includes(q) ||
        normalize(c.courseName).includes(q),
    )
    .sort(
      (a, b) =>
        Number(!normalize(a.courseCode).startsWith(q)) -
        Number(!normalize(b.courseCode).startsWith(q)),
    )
    .slice(0, MAX_COURSES)
    .map((course): Result => ({
      kind: "course",
      key: `course-${course.id}`,
      course,
    }));
  return [...courseHits, ...pageHits];
}

/** Üst bardaki arama: Ctrl K (Mac'te ⌘K) ile de açılır; dersler ve sayfalar. */
export function SearchPalette() {
  const { plan, me } = usePlanData();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const pages = me?.admin ? [...PAGES, "admin" as const] : PAGES;
  const results = open ? searchResults(query, plan?.courses ?? [], pages) : [];

  function close() {
    setOpen(false);
    setQuery("");
    setActive(0);
    triggerRef.current?.focus();
  }

  function choose(result: Result) {
    if (result.kind === "page") navigate(result.route);
    else navigate("semesters", `donem-${result.course.semester}`);
    close();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) =>
        results.length ? (i + step + results.length) % results.length : 0,
      );
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full max-w-md items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-500 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700"
        aria-label="Ders veya sayfa ara (Ctrl K)"
      >
        <Icon name="search" className="size-4.5" />
        <span className="flex-1 truncate">Ders veya kod ara</span>
        <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-xs text-slate-500 sm:inline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
          Ctrl K
        </kbd>
      </button>

      {/* Gövdeye taşınır: üst bar kendi katman bağlamını kurduğu için içeride kalsa menünün altında kalırdı */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-[12vh]">
            <div
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
              onClick={close}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Ara"
              className="relative flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 motion-safe:animate-pop dark:bg-slate-900 dark:ring-slate-800"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 dark:border-slate-800">
                <Icon name="search" className="size-5 text-slate-400" />
                <input
                  ref={inputRef}
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={listId}
                  aria-activedescendant={
                    results[active]
                      ? `${listId}-${results[active].key}`
                      : undefined
                  }
                  aria-label="Ders kodu, ders adı ya da sayfa"
                  placeholder="Ders kodu, ders adı ya da sayfa…"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  onKeyDown={onKeyDown}
                  className="w-full border-0 bg-transparent py-4 text-base shadow-none ring-0 outline-none focus:ring-0"
                />
                <kbd className="rounded-md border border-slate-200 px-1.5 py-0.5 text-xs text-slate-500 dark:border-slate-700">
                  Esc
                </kbd>
              </div>
              <ul
                id={listId}
                role="listbox"
                aria-label="Sonuçlar"
                className="overflow-y-auto p-2"
              >
                {results.length === 0 && (
                  <li className="muted px-3 py-6 text-center text-sm">
                    Sonuç yok
                  </li>
                )}
                {results.map((r, i) => (
                  <li
                    key={r.key}
                    id={`${listId}-${r.key}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(r)}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${
                      i === active ? "bg-orange-50 dark:bg-orange-500/15" : ""
                    }`}
                  >
                    {r.kind === "course" ? (
                      <>
                        <span className="w-20 shrink-0 font-mono text-sm font-semibold">
                          {r.course.courseCode}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm">
                          {r.course.courseName}
                        </span>
                        <span className="muted shrink-0 text-xs">
                          {r.course.semester}. dönem
                        </span>
                      </>
                    ) : (
                      <>
                        <Icon
                          name="arrowRight"
                          className="size-4 text-slate-400"
                        />
                        <span className="flex-1 text-sm font-medium">
                          {r.label}
                        </span>
                        <span className="muted text-xs">Sayfa</span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
