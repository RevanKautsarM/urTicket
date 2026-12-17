import { Component } from 'react';

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}>
                    <div className="max-w-md w-full rounded-2xl border p-6 text-center space-y-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                        <h2 className="text-lg font-bold">Terjadi Kesalahan Tampilan</h2>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                            Maaf, halaman mengalami gangguan saat dimuat. Silakan muat ulang halaman.
                        </p>
                        {import.meta.env.DEV && this.state.error && (
                            <pre className="text-left text-xs p-3 rounded-xl overflow-auto max-h-40 bg-red-500/10 text-red-400">
                                {this.state.error.message}
                            </pre>
                        )}
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                        >
                            Muat ulang
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}
