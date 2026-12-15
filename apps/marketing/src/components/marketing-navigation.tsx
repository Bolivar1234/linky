'use client';

import iconGithub from '@/assets/landing-page/integration-icons/icon-github.png';
import iconInstagram from '@/assets/landing-page/integration-icons/icon-instagram.png';
import iconSpotify from '@/assets/landing-page/integration-icons/icon-spotify.png';
import iconThreads from '@/assets/landing-page/integration-icons/icon-threads.png';
import iconTiktok from '@/assets/landing-page/integration-icons/icon-tiktok.png';
import { BrandMark, BrandWordmark } from '@/components/brand-mark';
import { useIsLoggedIn } from '@/hooks/use-is-logged-in';
import { Dialog } from '@headlessui/react';
import { ChevronDownIcon } from '@heroicons/react/20/solid';
import {
  AcademicCapIcon,
  Bars3Icon,
  BookOpenIcon,
  PhotoIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { LoginWidget } from '@trylinky/common';
import {
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@trylinky/ui';
import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const NAV_LINKS = [
  { href: '/i/pricing', label: 'Pricing' },
  { href: '/i/templates', label: 'Templates' },
];

const INTEGRATIONS: { name: string; href: string; icon: StaticImageData }[] = [
  { name: 'Spotify', href: '/i/integrations/spotify', icon: iconSpotify },
  { name: 'Instagram', href: '/i/integrations/instagram', icon: iconInstagram },
  { name: 'TikTok', href: '/i/integrations/tiktok', icon: iconTiktok },
  { name: 'Threads', href: '/i/integrations/threads', icon: iconThreads },
  { name: 'GitHub', href: '/i/integrations/github', icon: iconGithub },
];

const RESOURCES = [
  { href: '/i/explore', Icon: PhotoIcon, title: 'Explore' },
  { href: '/i/blog', Icon: BookOpenIcon, title: 'Blog' },
  { href: '/i/learn', Icon: AcademicCapIcon, title: 'Learn' },
];

export default function MarketingNavigation() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [heroDark, setHeroDark] = useState(false);
  const isLoggedIn = useIsLoggedIn();
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Detect whether the current page's hero is dark (re-check on navigation).
  useEffect(() => {
    setHeroDark(!!document.querySelector('[data-hero-dark]'));
  }, [pathname]);

  // Light-coloured nav content (over a dark hero, before scrolling).
  const light = !scrolled && heroDark;

  const linkClass = cn(
    'rounded-full px-3 py-2 text-sm font-medium transition-colors',
    light
      ? 'text-white/80 hover:bg-white/10 hover:text-white'
      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
  );

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300',
        scrolled
          ? 'border-zinc-950/5 bg-white/80 backdrop-blur-md'
          : 'border-transparent bg-transparent'
      )}
    >
      <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-6 px-4">
        {/* Left: logo + primary links */}
        <div className="flex items-center gap-7">
          <Link
            href="/"
            aria-label="Homepage"
            className={cn(
              'flex items-center gap-2 transition-colors',
              light ? 'text-white' : 'text-zinc-900'
            )}
          >
            <BrandMark size={22} />
            <BrandWordmark className="text-base" dark={light} />
          </Link>
          <div className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={linkClass}>
                {link.label}
              </Link>
            ))}

            {/* Integrations - quicklinks */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className={cn(linkClass, 'flex items-center gap-1')}>
                  Integrations
                  <ChevronDownIcon className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-60 rounded-2xl p-2"
              >
                {INTEGRATIONS.map((i) => (
                  <DropdownMenuItem key={i.href} asChild className="rounded-lg">
                    <Link href={i.href} className="flex items-center gap-3">
                      <Image
                        src={i.icon}
                        alt=""
                        width={22}
                        height={22}
                        className="size-[22px] rounded-md"
                      />
                      <span className="text-sm font-medium text-zinc-700">
                        {i.name}
                      </span>
                    </Link>
                  </DropdownMenuItem>
                ))}
                <div className="my-1 border-t border-zinc-950/5" />
                <DropdownMenuItem asChild className="rounded-lg">
                  <Link
                    href="/i/integrations"
                    className="text-sm font-medium text-zinc-900"
                  >
                    View all integrations →
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Resources - light list */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className={cn(linkClass, 'flex items-center gap-1')}>
                  Resources
                  <ChevronDownIcon className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-52 rounded-2xl p-2"
              >
                {RESOURCES.map(({ href, Icon, title }) => (
                  <DropdownMenuItem key={href} asChild className="rounded-lg">
                    <Link href={href} className="flex items-center gap-3">
                      <Icon className="size-4 text-zinc-400" />
                      <span className="text-sm font-medium text-zinc-700">
                        {title}
                      </span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Right: auth actions */}
        <div className="flex items-center gap-2">
          {isLoggedIn ? (
            <Button
              asChild
              variant="ghost"
              className={cn(
                'hidden rounded-full sm:flex',
                light
                  ? 'text-white hover:bg-white/10'
                  : 'text-zinc-700 hover:bg-zinc-100'
              )}
            >
              <a href="/edit">Dashboard →</a>
            </Button>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button
                asChild
                variant="ghost"
                className={cn(
                  'rounded-full',
                  light
                    ? 'text-white hover:bg-white/10'
                    : 'text-zinc-700 hover:bg-zinc-100'
                )}
              >
                {/* Plain <a>: /login lives in the frontend app, outside this
                    app's /i basePath. */}
                <a href="/login">Log in</a>
              </Button>
              <LoginWidget
                isSignup
                trigger={
                  <Button
                    className={cn(
                      'rounded-full font-semibold',
                      light
                        ? 'bg-white text-zinc-900 hover:bg-zinc-100'
                        : 'bg-zinc-900 text-white hover:bg-zinc-800'
                    )}
                  >
                    Get started
                  </Button>
                }
              />
            </div>
          )}
          <button
            type="button"
            className={cn(
              '-m-2.5 inline-flex items-center justify-center rounded-md p-2.5 md:hidden',
              light ? 'text-white' : 'text-zinc-700'
            )}
            onClick={() => setMobileMenuOpen(true)}
          >
            <span className="sr-only">Open main menu</span>
            <Bars3Icon className="size-6" aria-hidden="true" />
          </button>
        </div>
      </nav>

      <Dialog
        as="div"
        className="md:hidden"
        open={mobileMenuOpen}
        onClose={setMobileMenuOpen}
      >
        <div className="fixed inset-0 z-50" />
        <Dialog.Panel className="fixed inset-y-0 right-0 z-50 w-full overflow-y-auto bg-white px-4 py-4 sm:max-w-sm sm:ring-1 sm:ring-zinc-950/10">
          <div className="flex items-center gap-x-3">
            <Link
              href="/"
              aria-label="Homepage"
              className="-m-1.5 flex flex-1 items-center gap-2 p-1.5 text-zinc-900"
            >
              <BrandMark size={22} />
              <BrandWordmark className="text-base" />
            </Link>
            <LoginWidget
              isSignup
              trigger={
                <Button className="rounded-full bg-zinc-900 font-semibold text-white hover:bg-zinc-800">
                  Get started
                </Button>
              }
            />
            <button
              type="button"
              className="-m-2.5 rounded-md p-2.5 text-zinc-700"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="sr-only">Close menu</span>
              <XMarkIcon className="size-6" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-6 flow-root">
            <div className="-my-6 divide-y divide-zinc-950/5">
              <div className="space-y-1 py-6">
                {[
                  ...NAV_LINKS,
                  { href: '/i/integrations', label: 'Integrations' },
                  { href: '/i/explore', label: 'Explore' },
                  { href: '/i/blog', label: 'Blog' },
                  { href: '/i/learn', label: 'Learn' },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="-mx-3 block rounded-lg px-3 py-2.5 text-base font-medium text-zinc-900 hover:bg-zinc-50"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              {!isLoggedIn && (
                <div className="py-6">
                  <a
                    href="/login"
                    className="-mx-3 block rounded-lg px-3 py-2.5 text-base font-medium text-zinc-900 hover:bg-zinc-50"
                  >
                    Log in
                  </a>
                </div>
              )}
            </div>
          </div>
        </Dialog.Panel>
      </Dialog>
    </header>
  );
}
