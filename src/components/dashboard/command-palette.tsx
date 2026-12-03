"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Scissors,
  Settings,
  ExternalLink,
  LayoutGrid,
  Search,
  X,
} from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  group: "Navegación" | "Vistas públicas";
  href: string;
  external?: boolean;
  icon: React.ReactNode;
}

const COMMAND_ITEMS: CommandItem[] = [
  {
    id: "agenda",
    label: "Agenda y turnos",
    hint: "/dashboard",
    group: "Navegación",
    href: "/dashboard",
    icon: <CalendarDays className="w-4 h-4 text-neutral-500" />,
  },
  {
    id: "servicios",
    label: "Servicios y precios",
    hint: "/dashboard/servicios",
    group: "Navegación",
    href: "/dashboard/servicios",
    icon: <Scissors className="w-4 h-4 text-neutral-500" />,
  },
  {
    id: "config",
    label: "Marca, horarios y bloqueos",
    hint: "/dashboard/configuracion",
    group: "Navegación",
    href: "/dashboard/configuracion",
    icon: <Settings className="w-4 h-4 text-neutral-500" />,
  },
  {
    id: "landing",
    label: "Portada y simulador multi-rubro",
    hint: "/",
    group: "Navegación",
    href: "/",
    icon: <LayoutGrid className="w-4 h-4 text-neutral-500" />,
  },
  {
    id: "pub-barber",
    label: "Abrir reserva pública: Norte Barber Club",
    hint: "/r/norte-barber",
    group: "Vistas públicas",
    href: "/r/norte-barber",
    icon: <ExternalLink className="w-4 h-4 text-neutral-500" />,
  },
  {
    id: "pub-agency",
    label: "Abrir reserva pública: Estudio Vértice",
    hint: "/r/estudio-vertice",
    group: "Vistas públicas",
    href: "/r/estudio-vertice",
    icon: <ExternalLink className="w-4 h-4 text-neutral-500" />,
  },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = COMMAND_ITEMS.filter((item) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      item.label.toLowerCase().includes(q) ||
      item.hint.toLowerCase().includes(q)
    );
  });

  const handleSelect = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-neutral-200/90 bg-neutral-50/80 hover:bg-neutral-100/70 text-xs text-neutral-500 transition-colors cursor-pointer mb-4"
      >
        <span className="inline-flex items-center gap-2">
          <Search className="w-3.5 h-3.5 text-neutral-400" />
          Buscar acción...
        </span>
        <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-neutral-200 text-neutral-500">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[1px] flex items-start justify-center pt-24 px-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white border border-neutral-200 rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-neutral-100">
              <Search className="w-4 h-4 text-neutral-400" />
              <input
                type="text"
                autoFocus
                placeholder="Ir a agenda, servicios, configuración o link público..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 text-sm bg-transparent focus:outline-none text-neutral-900"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-neutral-400">
                  No se encontraron comandos para &ldquo;{query}&rdquo;.
                </p>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.href)}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl text-left hover:bg-neutral-100/80 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium text-neutral-800">
                      {item.icon}
                      {item.label}
                    </span>
                    <span className="text-xs font-mono text-neutral-400">
                      {item.hint}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}