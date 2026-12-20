"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronDown, ChevronRight, ClipboardList, Compass, Factory, FileCheck, FileSearch,
  Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun, Upload, Wallet, X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import type { OrderRequirement } from "@/types/domain";

export const views = [
  { id: "discover", label: "İhale Fırsatları", group: "opportunities", icon: Compass },
  { id: "tender", label: "Belge Yükle", group: "opportunities", icon: Upload },
  { id: "workshops", label: "Üretim Ortakları", group: "workflow", icon: Factory },
  { id: "cockpit", label: "Kâr ve Nakit", group: "workflow", icon: Wallet },
  { id: "clauses", label: "Onay ve Tutanak", group: "workflow", icon: FileCheck },
] as const;

export type WorkspaceView = (typeof views)[number]["id"];

interface WorkspaceShellProps {
  view: WorkspaceView;
  onView: (view: WorkspaceView) => void;
  order: OrderRequirement;
  orders: OrderRequirement[];
  onOrder: (id: string) => void;
  openClauses: number;
  onSummary: () => void;
  children: ReactNode;
}

export function WorkspaceShell({
  view, onView, order, orders, onOrder, openClauses, onSummary, children,
}: WorkspaceShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(() => typeof document === "undefined" || document.documentElement.classList.contains("dark"));
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 900px)");
    function closeDrawer() {
      if (desktop.matches) drawer.current?.close();
    }
    desktop.addEventListener("change", closeDrawer);
    return () => desktop.removeEventListener("change", closeDrawer);
  }, []);

  const currentViewLabel = views.find((item) => item.id === view)?.label ?? "";
  const opportunityViews = views.filter((item) => item.group === "opportunities");
  const workflowViews = views.filter((item) => item.group === "workflow");

  function renderNavGroup(
    title: string,
    items: readonly (typeof views)[number][],
    compact: boolean,
    mobile: boolean
  ) {
    return (
      <div className="sidebar-group">
        {!compact && <p className="sidebar-label">{title}</p>}
        {items.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className="sidebar-link"
            aria-current={view === id ? "page" : undefined}
            aria-label={label}
            title={compact ? label : undefined}
            onClick={() => {
              if (mobile) drawer.current?.close();
              onView(id);
            }}
          >
            <Icon size={18} />
            {!compact && <span>{label}</span>}
            {id === "discover" && (
              <span className="sidebar-pill" aria-hidden="true">{orders.length}</span>
            )}
            {id === "clauses" && openClauses > 0 && (
              <span className="sidebar-count" aria-hidden="true">{openClauses}</span>
            )}
          </button>
        ))}
      </div>
    );
  }

  function navigation(compact: boolean, mobile: boolean) {
    return (
      <>
        <div className="sidebar-brand">
          <BrandLogo size={34} />
          {!compact && (
            <div>
              <strong>OrtakHat</strong>
              <small>ÜRETİM AĞI</small>
            </div>
          )}
        </div>
        <div className="file-switch">
          {!compact && <p className="sidebar-label">Çalışma alanı</p>}
          <label className="order-select" title={order.title}>
            <span className="sr-only">Aktif ihale dosyası</span>
            <FileSearch size={16} aria-hidden="true" />
            <select value={order.id} onChange={(event) => onOrder(event.target.value)}>
              {orders.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.title} · {item.code.split(" ")[0]}
                </option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </label>
        </div>
        <nav aria-label="Ana navigasyon" className="sidebar-nav">
          {renderNavGroup("Fırsatlar", opportunityViews, compact, mobile)}
          {renderNavGroup("Karar Akışı", workflowViews, compact, mobile)}
        </nav>
        {!compact && <div className="sidebar-footer">
          <div className="file-status">
            <span className="sidebar-label">Aktif dosya</span>
            <strong>{order.title}</strong>
            <button type="button" onClick={() => { if (mobile) drawer.current?.close(); onView("clauses"); }}>
              <FileCheck size={15} /> {openClauses ? `${openClauses} kritik madde açık` : "Onayları incele"} <ChevronRight size={14} />
            </button>
          </div>
        </div>}
      </>
    );
  }

  return (
    <div className="workspace">
      <a href="#main-content" className="skip-link">İçeriğe geç</a>
      <aside className={`sidebar sidebar-desktop ${collapsed ? "sidebar-compact" : ""}`}>
        {navigation(collapsed, false)}
      </aside>
      <dialog
        ref={drawer}
        className="mobile-drawer sidebar"
        aria-label="Çalışma alanı menüsü"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="drawer-inner">
          <button type="button" className="drawer-close" aria-label="Menüyü kapat" onClick={() => drawer.current?.close()}>
            <X size={19} />
          </button>
          {navigation(false, true)}
        </div>
      </dialog>
      <div className="workspace-main">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="breadcrumb">
              <button type="button" className="icon-button mobile-menu" aria-label="Menüyü aç"
                aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}><Menu size={19} /></button>
              <button type="button" className="desktop-toggle icon-button" aria-label={collapsed ? "Menüyü genişlet" : "Menüyü daralt"}
                aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
                {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              </button>
              <span className="breadcrumb-root">Çalışma alanı</span>
              <ChevronRight className="breadcrumb-root" size={14} />
              <span>{currentViewLabel}</span>
              {!order.custom && <span className="demo-chip" title="Aktif sipariş sentetik demo verisidir">Demo</span>}
            </div>
            <div className="top-actions">
              <span className="file-code">{order.code.split(" ")[0]}</span>
              <button type="button" className="icon-button" aria-label={dark ? "Açık temaya geç" : "Koyu temaya geç"}
                title={dark ? "Açık tema" : "Koyu tema"} onClick={() => setDark((value) => !value)}>
                {dark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <button type="button" aria-label="Karar Tutanağı" className="primary-button summary-button" onClick={onSummary}>
                <ClipboardList size={17} /><span>Karar Tutanağı</span>
              </button>
            </div>
          </div>
        </header>
        <main className="work-content" id="main-content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
