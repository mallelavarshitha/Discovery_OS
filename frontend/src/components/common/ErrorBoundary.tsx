'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Link from 'next/link';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled UI Error Caught by ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#F8FAFC] p-6 text-[#0F172A]">
          <div className="max-w-lg w-full p-8 rounded-2xl bg-[#FFFFFF] border border-[#FECACA] shadow-xl text-center space-y-6">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center text-[#DC2626]">
              <AlertTriangle className="w-8 h-8 animate-bounce" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">
                Scientific Workspace Disruption
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                An unexpected interface exception occurred while rendering this research view.
                Our autonomous engine has logged the trace.
              </p>
            </div>

            {this.state.error && (
              <div className="p-3 bg-[#FEF2F2] rounded-lg border border-[#FECACA] text-left overflow-x-auto text-xs font-mono text-[#991B1B]">
                {this.state.error.message || 'Unknown Runtime Exception'}
              </div>
            )}

            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                onClick={this.handleReset}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4C1D95] hover:bg-[#3B0764] text-white font-semibold text-sm transition-all duration-200 shadow-xs"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Application
              </button>

              <Link
                href="/dashboard"
                onClick={() => this.setState({ hasError: false, error: null })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] font-medium text-sm border border-[#CBD5E1] transition-all duration-200"
              >
                <Home className="w-4 h-4" />
                Return to Dashboard
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
