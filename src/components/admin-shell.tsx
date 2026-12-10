"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  Bell,
  CalendarDays,
  CarFront,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Gauge,
  LayoutDashboard,
  Menu,
  Moon,
  Package,
  ReceiptText,
  Search,
  Settings,
  Tags,
  Sun,
  UsersRound,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { productName } from "@/modules/dashboard/data";

const groups = [
  { title: "GENERAL", items: [{ title: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "OPERACIONES",
    items: [
      { title: "Ordenes de trabajo", icon: ClipboardList },
      { title: "Agenda", icon: CalendarDays },
      { title: "Vehiculos", icon: CarFront },
      { title: "Propietarios", icon: UsersRound },
      { title: "Mecanicos", icon: Wrench },
      { title: "Servicios", icon: Tags },
      { title: "Cotizaciones", icon: ReceiptText },
    ],
  },
  {
    title: "ADMINISTRACION",
    items: [
      { title: "Inventario", icon: Package },
      { title: "Facturacion", icon: ReceiptText },
      { title: "Reportes", icon: ChartNoAxesCombined },
    ],
  },
];

export function Drawer({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className="drawer"
          onChange={(event) => {
            const field = event.target;
            if (!(field instanceof HTMLSelectElement)) return;
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
              return;
            field.animate([{ backgroundColor: "var(--soft)" }, {}], {
              duration: 175,
              easing: "ease-out",
            });
          }}
        >
          <div className="drawer-head">
            <div>
              <Dialog.Title>{title}</Dialog.Title>
              <Dialog.Description>{description}</Dialog.Description>
            </div>
            <Dialog.Close className="icon-button" aria-label="Cerrar panel">
              <X size={19} />
            </Dialog.Close>
          </div>
          <div className="drawer-content">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function AdminShell({
  children,
  onNavigate,
  onSearch,
  active,
  roleName,
  name,
  workshop,
  unread,
  allowed,
}: {
  children: ReactNode;
  onNavigate: (title: string) => void;
  onSearch: () => void;
  active: string;
  roleName: string;
  name: string;
  workshop: string;
  unread: boolean;
  allowed: string[];
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const [mobile, setMobile] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("motorflow-theme") === "dark";
    document.documentElement.dataset.theme = saved ? "dark" : "light";
    const frame = requestAnimationFrame(() => setDark(saved));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onSearch();
      }
      if (event.key === "Escape") setMobile(false);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [onSearch]);

  function navigate(title: string) {
    setMobile(false);
    onNavigate(title);
  }

  function toggleTheme() {
    const theme = dark ? "light" : "dark";
    localStorage.setItem("motorflow-theme", theme);
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
  }

  return (
    <div className="app-shell">
      {mobile && (
        <button
          className="mobile-backdrop"
          aria-label="Ocultar menu"
          onClick={() => setMobile(false)}
        />
      )}
      <aside
        className={mobile ? "sidebar sidebar-open" : "sidebar"}
        id="primary-sidebar"
      >
        <div className="brand">
          <div className="brand-mark">
            <Gauge size={25} strokeWidth={2.2} />
          </div>
          <div>
            <strong>{productName}</strong>
            <span>Gestion de talleres</span>
          </div>
          <button
            className="mobile-close"
            aria-label="Cerrar navegacion"
            onClick={() => setMobile(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav aria-label="Navegacion principal">
          {groups.map((group) => {
            const items = group.items.filter(({ title }) =>
              allowed.includes(title),
            );
            if (!items.length) return null;
            return (
              <div className="nav-group" key={group.title}>
                <div className="nav-title">{group.title}</div>
                {items.map(({ title, icon: Icon }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => navigate(title)}
                    className={
                      title === active ? "nav-item current" : "nav-item"
                    }
                    aria-current={title === active ? "page" : undefined}
                  >
                    <Icon size={17} />
                    <span>{title}</span>
                    {title === active && <span className="nav-active-dot" />}
                  </button>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          {allowed.includes("Configuracion") && (
            <button
              className={
                active === "Configuracion" ? "nav-item current" : "nav-item"
              }
              aria-current={active === "Configuracion" ? "page" : undefined}
              onClick={() => navigate("Configuracion")}
            >
              <Settings size={17} />
              <span>Configuracion</span>
            </button>
          )}
          <button
            className="nav-item"
            onClick={() => navigate("Ayuda y soporte")}
          >
            <CircleHelp size={17} />
            <span>Ayuda y soporte</span>
          </button>
          <div className="workspace">
            <div className="workshop-icon">
              <Wrench size={16} />
            </div>
            <div>
              <strong>{workshop}</strong>
              <span>Espacio de trabajo</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <button
            className="icon-button mobile-trigger"
            aria-label="Abrir navegacion"
            aria-expanded={mobile}
            aria-controls="primary-sidebar"
            onClick={() => setMobile(true)}
          >
            <Menu size={20} />
          </button>
          <div className="breadcrumb">
            <span>Inicio</span>
            <ChevronRight size={13} />
            <strong>{active}</strong>
          </div>
          <div className="top-actions">
            <button
              className="search-trigger"
              aria-label="Buscar en MotorFlow"
              onClick={onSearch}
            >
              <Search size={16} />
              <span>Buscar en MotorFlow</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="icon-button theme-button"
              aria-label={dark ? "Activar tema claro" : "Activar tema oscuro"}
              onClick={toggleTheme}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="icon-button notification-button"
              aria-label="Notificaciones"
              onClick={() => navigate("Notificaciones")}
            >
              <Bell size={18} />
              {unread && <i />}
            </button>
            <button
              className="profile"
              aria-label={"Perfil de " + name}
              onClick={() => navigate("Perfil")}
            >
              <span className="avatar">{initials}</span>
              <span className="profile-text">
                <strong>{name}</strong>
                <small>{roleName}</small>
              </span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
