import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { getLang, t } from '../i18n';
import type { DepartmentSummary } from '../types';
import { Icon } from './icons';
import { normalize } from './SearchPalette';

interface Props {
  /** Düzeydeki tüm programlar; arama fakülte sınırı tanımaz. */
  programs: DepartmentSummary[];
  /** Seçili fakülte; aramasız liste bununla sınırlanır ('' ise hepsi). */
  faculty: string;
  value: string;
  onPick: (program: DepartmentSummary) => void;
}

export const nameOf = (d: DepartmentSummary) => (getLang() === 'tr' ? d.name : d.nameEn);
export const facultyOf = (d: DepartmentSummary) => (getLang() === 'tr' ? d.faculty : d.facultyEn);

/** Seçilebilen (verisi doğrulanmış) müfredatlar. */
export const openCurricula = (d?: DepartmentSummary) => d?.curricula.filter((c) => c.available !== false) ?? [];

/** Program seçim kutusu: kapalıyken tek satır, açılınca aramalı ve klavyeyle gezilebilen liste. */
export function ProgramPicker({ programs, faculty, value, onPick }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('');
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();

  const listFor = (text: string) => {
    const needle = normalize(text);
    // İki dildeki ad da eşleşir
    if (needle) return programs.filter((d) => normalize(d.name).includes(needle) || normalize(d.nameEn).includes(needle));
    return faculty ? programs.filter((d) => d.faculty === faculty) : programs;
  };
  const matches = listFor(query);
  const enabled = matches.filter((d) => openCurricula(d).length > 0);
  const selected = programs.find((d) => d.code === value);
  const showFaculty = !faculty || normalize(query) !== '';
  const optionId = (code: string) => `${id}-option-${code}`;

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Klavyeyle gezilen satır görünür kalsın
  useEffect(() => {
    if (!open || !active) return;
    listRef.current?.querySelector(`[data-code="${active}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active]);

  function show() {
    const list = listFor('').filter((d) => openCurricula(d).length > 0);
    setQuery('');
    setActive(list.some((d) => d.code === value) ? value : (list[0]?.code ?? ''));
    setOpen(true);
  }

  function close(refocus = true) {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }

  function pick(program: DepartmentSummary) {
    onPick(program);
    close();
  }

  function search(text: string) {
    setQuery(text);
    setActive(listFor(text).find((d) => openCurricula(d).length > 0)?.code ?? '');
  }

  function move(step: 1 | -1) {
    if (!enabled.length) return;
    const i = enabled.findIndex((d) => d.code === active);
    setActive(enabled[(i + step + enabled.length) % enabled.length].code);
  }

  function onSearchKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      move(e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Enter') {
      e.preventDefault(); // formu göndermesin
      const match = enabled.find((d) => d.code === active);
      if (match) pick(match);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  }

  /** Odak kutunun dışına çıkınca (dışarı tıklama, Tab) liste kapanır. */
  function onBlur(e: FocusEvent<HTMLDivElement>) {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }

  return (
    <div className="field" onBlur={onBlur}>
      <span id={`${id}-label`}>{t('Program')}</span>
      <button
        ref={triggerRef}
        type="button"
        className="control flex min-h-11 w-full items-center justify-between gap-2 text-left"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        onMouseDown={(e) => open && e.preventDefault()}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            show();
          }
        }}
      >
        <span id={`${id}-value`} className={selected ? 'min-w-0' : 'muted min-w-0'}>
          {selected ? nameOf(selected) : t('Program seç')}
        </span>
        <Icon name="chevronDown" className={`size-4 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-lg shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
          // Listeye ve kaydırma çubuğuna basmak aramadan odağı almasın (liste kapanmasın)
          onMouseDown={(e) => e.target !== inputRef.current && e.preventDefault()}
        >
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            className="min-h-11 w-full"
            aria-label={t('Program ara')}
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={enabled.some((d) => d.code === active) ? optionId(active) : undefined}
            autoComplete="off"
            placeholder={t('Tüm programlarda ara')}
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={onSearchKey}
          />
          <ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            aria-labelledby={`${id}-label`}
            className="flex max-h-72 flex-col gap-1 overflow-y-auto overscroll-contain"
          >
            {matches.map((d) => {
              const soon = openCurricula(d).length === 0;
              const chosen = d.code === value;
              const highlighted = d.code === active;
              return (
                <li
                  key={d.code}
                  id={optionId(d.code)}
                  data-code={d.code}
                  role="option"
                  aria-selected={chosen}
                  aria-disabled={soon || undefined}
                  className={[
                    'flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-1.5',
                    soon ? 'cursor-default opacity-50' : 'cursor-pointer',
                    // Seçim turuncu dolgu + onay; fare/klavye gezintisi gri dolgu + çerçeve
                    chosen
                      ? 'bg-orange-100 font-semibold text-orange-900 dark:bg-orange-500/20 dark:text-orange-200'
                      : highlighted
                        ? 'bg-slate-100 dark:bg-slate-800'
                        : '',
                    highlighted ? 'ring-2 ring-slate-400 ring-inset dark:ring-slate-500' : '',
                  ].join(' ')}
                  onMouseMove={() => !soon && setActive(d.code)}
                  onClick={() => !soon && pick(d)}
                >
                  <span className="flex min-w-0 flex-col">
                    <span>
                      {nameOf(d)}
                      {soon && ` · ${t('yakında')}`}
                    </span>
                    {showFaculty && <span className="muted text-xs font-normal">{facultyOf(d)}</span>}
                    {d.code === 'tip' && (
                      <span className="text-xs font-normal">
                        {t("Tıp'ın kurul sistemi farklı olduğu için üzerinde çalışıyoruz.")}
                      </span>
                    )}
                  </span>
                  {chosen && <Icon name="check" className="size-5" />}
                </li>
              );
            })}
            {matches.length === 0 && <li className="muted px-3 py-2 font-normal">{t('Program bulunamadı')}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
