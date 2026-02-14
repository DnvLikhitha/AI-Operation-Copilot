import { Bell, Search, User } from 'lucide-react'
import { useState } from 'react'

interface HeaderProps {
    sidebarWidth: string
}

export default function Header({ sidebarWidth }: HeaderProps) {
    const [searchFocused, setSearchFocused] = useState(false)

    return (
        <header
            style={{
                position: 'fixed',
                top: 0,
                left: sidebarWidth,
                right: 0,
                height: '72px',
                background: 'rgba(10, 14, 26, 0.8)',
                backdropFilter: 'blur(16px)',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 32px',
                zIndex: 40,
                transition: 'left 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
        >
            {/* Search */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: searchFocused ? 'var(--color-bg-elevated)' : 'var(--color-bg-card)',
                    border: `1px solid ${searchFocused ? 'var(--color-accent-primary)' : 'var(--color-border)'}`,
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 16px',
                    width: '360px',
                    transition: 'all 0.2s ease',
                }}
            >
                <Search size={16} color="var(--color-text-muted)" />
                <input
                    type="text"
                    placeholder="Search models, alerts, actions..."
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        color: 'var(--color-text-primary)',
                        fontSize: '14px',
                        width: '100%',
                    }}
                />
                <kbd
                    style={{
                        fontSize: '11px',
                        color: 'var(--color-text-muted)',
                        background: 'var(--color-bg-primary)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        border: '1px solid var(--color-border)',
                    }}
                >
                    ⌘K
                </kbd>
            </div>

            {/* Right actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* Notifications */}
                <button
                    style={{
                        position: 'relative',
                        width: 40,
                        height: 40,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--color-bg-card)',
                        color: 'var(--color-text-secondary)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                    }}
                >
                    <Bell size={18} />
                    <span
                        style={{
                            position: 'absolute',
                            top: 6,
                            right: 6,
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: 'var(--color-critical)',
                            boxShadow: '0 0 6px var(--color-critical)',
                        }}
                    />
                </button>

                {/* User avatar */}
                <button
                    style={{
                        width: 40,
                        height: 40,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 'var(--radius-md)',
                        background: 'linear-gradient(135deg, var(--color-accent-primary), var(--color-accent-secondary))',
                        border: 'none',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                    }}
                >
                    <User size={18} color="white" />
                </button>
            </div>
        </header>
    )
}
