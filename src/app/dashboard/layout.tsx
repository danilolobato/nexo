import Link from "next/link";
import {
  CalendarDays,
  Scissors,
  Settings,
  ExternalLink,
  LayoutGrid,
} from "lucide-react";
import { CommandPalette } from "@/components/dashboard/command-palette";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-neutral-900 flex flex-col md:flex-row">
      {/* Sidebar limpio */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-neutral-200/80 p-4 md:p-6 flex flex-col justify-between shrink-0">
        <div>
          <Link
            href="/"
            className="flex items-center gap-2.5 font-semibold tracking-tight text-lg px-2 mb-5"
          >
            <span className="w-7 h-7 rounded-lg bg-neutral-950 text-white flex items-center justify-center text-xs font-bold">
              N
            </span>
            Nexo
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 ml-auto">
              Studio
            </span>
          </Link>

          <CommandPalette />

          <nav className="space-y-1">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-900 bg-neutral-100/80 transition-colors"
            >
              <CalendarDays className="w-4 h-4 text-neutral-700" />
              Agenda y turnos
            </Link>

            <Link
              href="/dashboard/servicios"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50 transition-colors"
            >
              <Scissors className="w-4 h-4 text-neutral-500" />
              Servicios y precios
            </Link>

            <Link
              href="/dashboard/configuracion"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50 transition-colors"
            >
              <Settings className="w-4 h-4 text-neutral-500" />
              Marca, horarios y bloqueos
            </Link>
          </nav>
        </div>

        <div className="mt-6 md:mt-0 pt-4 border-t border-neutral-200/70 space-y-2">
          <Link
            href="/r/norte-barber"
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50 transition-colors"
          >
            <span>Link público barbería</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/"
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <span>Volver a portada</span>
            <LayoutGrid className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>

      {/* Contenido principal */}
      <main className="flex-1 min-w-0 p-6 md:p-10">{children}</main>
    </div>
  );
}