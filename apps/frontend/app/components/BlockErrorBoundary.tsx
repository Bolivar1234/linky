'use client';

import { captureException } from '@sentry/nextjs';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children?: ReactNode;
  blockId?: string;
  blockType?: string;
}

interface State {
  error: Error | null;
}

/**
 * Contains a render error to the one block that threw (LINKY-14). Without it,
 * any block failing to render (a missing integration, an unconfigured map,
 * bad saved data) unmounted the whole editor or public page into Next's
 * "Application error" screen. The block's frame and edit toolbar stay, so the
 * owner can still edit or delete it.
 */
export class BlockErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(
      `[block] ${this.props.blockType ?? 'block'} ${this.props.blockId ?? ''} failed to render`,
      error
    );
    captureException(error, {
      tags: { blockType: this.props.blockType },
      extra: {
        blockId: this.props.blockId,
        componentStack: info.componentStack,
      },
    });
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full w-full items-center justify-center text-center text-sm text-sys-label-secondary">
          This block couldn&apos;t be displayed.
        </div>
      );
    }
    return this.props.children;
  }
}
