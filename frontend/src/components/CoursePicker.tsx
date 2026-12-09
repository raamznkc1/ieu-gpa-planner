import { t } from "../i18n";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import type { CatalogCourse } from "../types";

interface Props {
  options: CatalogCourse[];
  onPick: (course: CatalogCourse) => void;
  label: string;
  placeholder?: string;
  /** En fazla kaç sonuç listelensin (yaklaşık 8'i görünür, fazlası liste içinde kaydırılır). */
  limit?: number;
}

/** Yaklaşık 8 satırlık liste yüksekliği (px). */
const LIST_MAX = 288;
const GAP = 4;

/**
 * Liste body'ye (portal) ve `position: fixed` ile çizilir: dönem kartlarının animasyonlarının açtığı
 * katmanların (stacking context) ve katlanır gövdenin overflow-hidden'ının altında kalmaz.
 * Altta yer yoksa yukarı açılır.
 */
function listPosition(input: HTMLElement): CSSProperties {
  const r = input.getBoundingClientRect();
  const viewport = window.visualViewport?.height ?? window.innerHeight;
  const below = viewport - r.bottom - GAP * 2;
  const above = r.top - GAP * 2;
  const up = below < Math.min(LIST_MAX, 160) && above > below;
  const maxHeight = Math.max(96, Math.min(LIST_MAX, up ? above : below));
  return {
    position: "fixed",
    left: r.left,
    width: r.width,
    maxHeight,
    ...(up
      ? { bottom: window.innerHeight - r.top + GAP }
      : { top: r.bottom + GAP }),
  };
}

/** "se115", "SE 115", "programming" → karşılaştırma için sadeleştirilmiş metin. */
const simplify = (s: string) => s.toLocaleLowerCase("tr").replace(/\s+/g, "");

/** Ders kodu ya da adına göre arama yapan, klavyeyle de kullanılabilen seçim kutusu. */
export function CoursePicker({
  options,
  onPick,
  label,
  placeholder = t("Ders ara (kod ya da ad)"),
  limit = 50,
}: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [style, setStyle] = useState<CSSProperties | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const q = simplify(query);
  const matches = q
    ? options
        .filter(
          (o) => simplify(o.code).includes(q) || simplify(o.name).includes(q),
        )
        .slice(0, limit)
    : [];
  const visible = open && matches.length > 0;

  // Liste açıkken kutunun yerini izle (kaydırma, yeniden boyutlanma, mobil klavye)
  useLayoutEffect(() => {
    if (!visible || !inputRef.current) return;
    const update = () =>
      inputRef.current && setStyle(listPosition(inputRef.current));
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, [visible]);

  // Klavyeyle seçilen öneri görünür kalsın
  useEffect(() => {
    if (!visible) return;
    const option = listRef.current?.children[active] as HTMLElement | undefined;
    option?.scrollIntoView?.({ block: "nearest" });
  }, [active, visible]);

  function pick(course: CatalogCourse) {
    onPick(course);
    setQuery("");
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && matches.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % matches.length);
    } else if (e.key === "ArrowUp" && matches.length) {
      e.preventDefault();
      setActive((a) => (a - 1 + matches.length) % matches.length);
    } else if (e.key === "Enter" && visible) {
      e.preventDefault();
      pick(matches[active] ?? matches[0]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative min-w-56 flex-1">
      <input
        ref={inputRef}
        role="combobox"
        aria-label={label}
        aria-expanded={visible}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={visible ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder={placeholder}
        className="w-full"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      />
      {visible &&
        style &&
        createPortal(
          <ul
            ref={listRef}
            role="listbox"
            id={listId}
            aria-label={label}
            style={style}
            // Kaydırma çubuğunu sürüklemek kutudan odağı almasın (liste kapanmasın)
            onMouseDown={(e) => e.preventDefault()}
            className="z-50 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1 shadow-xl shadow-slate-900/10 motion-safe:animate-pop dark:border-slate-700 dark:bg-slate-900"
          >
            {matches.map((m, i) => (
              <li
                key={m.code}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-sm ${i === active ? "bg-orange-50 text-orange-900 dark:bg-orange-500/15 dark:text-orange-100" : "hover:bg-slate-100 dark:hover:bg-slate-800"}`}
                // onBlur'dan önce çalışsın diye mouseDown
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(m);
                }}
              >
                <strong className="font-semibold">{m.code}</strong> {m.name}{" "}
                <span className="muted">· {t("{n} AKTS", { n: m.ects })}</span>
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </div>
  );
}
