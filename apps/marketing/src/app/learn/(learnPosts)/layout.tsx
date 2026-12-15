import { Metadata } from 'next';
import { ReactNode } from 'react';

export const metadata: Metadata = {
  title: {
    template: '%s | abtme.nyc',
    default: 'Learn | abtme.nyc',
  },
};

export default function LearnPostLayout({ children }: { children: ReactNode }) {
  return children;
}
