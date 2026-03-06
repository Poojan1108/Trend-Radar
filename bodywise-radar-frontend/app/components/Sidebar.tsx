"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const NAV_ITEMS = [
    { href: "/", label: "Dashboard", icon: "dashboard" },
    { href: "/database", label: "Database", icon: "database" },
    { href: "/settings", label: "Settings", icon: "settings" },
];

export default function Sidebar() {
    const pathname = usePathname();
    const [collapsed, setCollapsed] = useState(false);

    return (
        <aside className={`sticky top-0 h-screen flex flex-col border-r border-[var(--color-primary)]/10 bg-[#071a10] transition-all duration-300 shrink-0 ${collapsed ? 'w-[68px]' : 'w-[220px]'}`}>
            {/* Logo */}
            <div className="flex items-center gap-3 px-4 py-5 border-b border-[var(--color-primary)]/10 min-h-[73px]">
                <Link href="/" className="text-[var(--color-primary)] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined" style={{ fontSize: "28px" }}>radar</span>
                </Link>
                {!collapsed && (
                    <Link href="/">
                        <span className="text-sm font-bold text-white whitespace-nowrap">Trend Radar</span>
                    </Link>
                )}
            </div>

            {/* Nav Links */}
            <nav className="flex-1 flex flex-col gap-1 p-3 mt-2">
                {NAV_ITEMS.map((item) => {
                    const isActive = pathname === item.href ||
                        (item.href !== "/" && pathname.startsWith(item.href));
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                                isActive
                                    ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)] shadow-sm'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                            title={collapsed ? item.label : undefined}
                        >
                            <span className="material-symbols-outlined text-[20px] shrink-0">{item.icon}</span>
                            {!collapsed && <span>{item.label}</span>}
                        </Link>
                    );
                })}
            </nav>

            {/* Collapse toggle */}
            <div className="p-3 border-t border-[var(--color-primary)]/10">
                <button
                    onClick={() => setCollapsed(!collapsed)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all w-full text-sm"
                    title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                    <span className={`material-symbols-outlined text-[20px] transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`}>
                        chevron_left
                    </span>
                    {!collapsed && <span>Collapse</span>}
                </button>
            </div>
        </aside>
    );
}
