"use client";

import { Search } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { resultKinds, searchHref, type SearchResult } from "./types";

export function SearchForm({ initial }: { initial: string }) {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [response, setResponse] = useState<{
    term: string;
    results: SearchResult[];
    error?: boolean;
  }>();
  const term = value.trim();
  const visible = open && (term.length >= 2 || /^\d$/.test(term));
  const current = response?.term === term ? response : undefined;
  const suggestions = current?.results ?? [];

  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          "/gestion/buscar/sugerencias?" + new URLSearchParams({ q: term }),
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error();
        const results: SearchResult[] = await res.json();
        if (!controller.signal.aborted) setResponse({ term, results });
      } catch {
        if (!controller.signal.aborted)
          setResponse({ term, results: [], error: true });
      }
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term, visible]);

  function select(result: SearchResult) {
    setOpen(false);
    router.push(searchHref(result));
  }

  return (
    <form
      className="directory-filters workspace-search-form"
      action="/gestion/buscar"
      onSubmit={() => setOpen(false)}
    >
      <div className="workspace-search-field">
        <label className="search-input">
          <Search size={16} />
          <input
            role="combobox"
            type="search"
            name="q"
            aria-label="Buscar en MotorFlow"
            aria-autocomplete="list"
            aria-expanded={visible}
            aria-controls={visible ? listId : undefined}
            aria-activedescendant={
              visible && suggestions[active] ? listId + "-" + active : undefined
            }
            placeholder="Placa, propietario u orden"
            value={value}
            maxLength={75}
            required
            autoComplete="off"
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onChange={(event) => {
              setValue(event.target.value);
              setActive(-1);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && visible) {
                event.preventDefault();
                setOpen(false);
                setActive(-1);
              }
              if (
                (event.key === "ArrowDown" || event.key === "ArrowUp") &&
                suggestions.length
              ) {
                event.preventDefault();
                setOpen(true);
                setActive((index) =>
                  event.key === "ArrowDown"
                    ? (index + 1) % suggestions.length
                    : index <= 0
                      ? suggestions.length - 1
                      : index - 1,
                );
              }
              if (event.key === "Enter" && visible && suggestions[active]) {
                event.preventDefault();
                select(suggestions[active]);
              }
            }}
          />
        </label>
        {visible && (
          <div className="panel search-suggestions">
            <ul id={listId} role="listbox" aria-label="Sugerencias">
              {suggestions.map((result, index) => (
                <li
                  key={result.kind + result.id}
                  id={listId + "-" + index}
                  role="option"
                  aria-selected={index === active}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => select(result)}
                >
                  <span>
                    <strong>{result.label}</strong>
                    <small>{result.detail}</small>
                  </span>
                  <span className="status-tag diagnosis">
                    {resultKinds[result.kind]}
                  </span>
                </li>
              ))}
            </ul>
            {!suggestions.length && (
              <p role="status">
                {!current
                  ? "Buscando..."
                  : current.error
                    ? "Las sugerencias no estan disponibles."
                    : "Sin coincidencias."}
              </p>
            )}
          </div>
        )}
      </div>
      <button className="filter-button">Buscar</button>
    </form>
  );
}
