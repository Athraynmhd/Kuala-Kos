"use client";
import type { ReactNode } from "react";
import { clock } from "@/lib/live";
import { statusLabels, type PropertyStatus } from "@/lib/supply";

export type NavItem = { id: string; label: string; count?: number; href?: string };

/** Kerangka dasbor: navigasi samping (tab di ponsel) dan isi. */
export function Shell({ title, nav, active, onSelect, children }: {
    title: string; nav?: NavItem[]; active?: string; onSelect?: (id: string) => void; children: ReactNode;
}) {
    return <div className="kk-dash"><div className={`kk-dash-inner${nav ? "" : " no-side"}`}>
        {nav && <nav className="kk-side" aria-label={title}>
            <div className="kk-side-title">{title}</div>
            <div role="tablist" aria-label={title} style={{ display: "contents" }}>
                {nav.filter(item => !item.href).map(item =>
                    <button key={item.id} type="button" role="tab" className="kk-nav" aria-selected={active === item.id} onClick={() => onSelect?.(item.id)}>
                        <span>{item.label}</span>{!!item.count && <span className="kk-count" aria-label={`${item.count} menunggu`}>{item.count}</span>}
                    </button>)}
            </div>
            {nav.filter(item => item.href).map(item => <a key={item.id} className="kk-nav" href={item.href}>{item.label}</a>)}
        </nav>}
        <main className="kk-main" id="isi">{children}</main>
    </div></div>;
}

export function Head({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
    return <div className="kk-head">
        <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
        {children && <div className="d-flex flex-wrap align-items-center gap_12">{children}</div>}
    </div>;
}

/** Penanda pembaruan otomatis beserta tombol muat ulang. */
export function Live({ updatedAt, busy, onRefresh }: { updatedAt: Date | null; busy: boolean; onRefresh: () => void }) {
    return <span className="kk-live">
        <span className={`kk-dot${updatedAt ? "" : " off"}`} aria-hidden="true" />
        <span>{busy ? "Memperbarui…" : updatedAt ? `Diperbarui otomatis · ${clock(updatedAt)}` : "Memuat…"}</span>
        <button type="button" onClick={onRefresh} disabled={busy}>Muat ulang</button>
    </span>;
}

export function Stat({ label, value, hint, tone, onClick, href }: {
    label: string; value: ReactNode; hint?: ReactNode; tone?: "warn" | "alert"; onClick?: () => void; href?: string;
}) {
    const body = <><span className="kk-stat-label">{label}</span><span className="kk-stat-value">{value}</span>{hint && <span className="kk-stat-hint">{hint}</span>}</>;
    const className = `kk-stat${tone ? ` ${tone}` : ""}`;
    if (href) return <a className={className} href={href}>{body}</a>;
    if (onClick) return <button type="button" className={className} onClick={onClick}>{body}</button>;
    return <div className={className}>{body}</div>;
}

export function StatusBadge({ status }: { status: PropertyStatus }) {
    return <span className={`kk-badge ${status}`}>{statusLabels[status]}</span>;
}

export function Thumb({ src, alt = "" }: { src?: string | null; alt?: string }) {
    // eslint-disable-next-line @next/next/no-img-element -- gambar kecil dari /media atau aset statis; next/image tidak perlu di sini
    return src ? <img className="kk-thumb" src={src} alt={alt} loading="lazy" /> : <div className="kk-thumb-empty">Belum ada foto</div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
    return <div className="kk-empty"><strong>{title}</strong>{children}</div>;
}
