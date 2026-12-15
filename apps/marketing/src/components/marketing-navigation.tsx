'use client';

import iconGithub from '@/assets/landing-page/integration-icons/icon-github.png';
import iconInstagram from '@/assets/landing-page/integration-icons/icon-instagram.png';
import iconSpotify from '@/assets/landing-page/integration-icons/icon-spotify.png';
import iconThreads from '@/assets/landing-page/integration-icons/icon-threads.png';
import iconTiktok from '@/assets/landing-page/integration-icons/icon-tiktok.png';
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
import { useState } from 'react';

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
  const isLoggedIn = useIsLoggedIn();
  const linkClass =
    'px-3 py-2 text-sm font-bold transition-colors hover:text-[#ffcb05]';
  const ctaClass =
    'rounded-sm bg-[#ffcb05] px-3 font-bold text-[#151515] hover:bg-white sm:px-5';
  const home = (
    <Link
      href="/"
      aria-label="abtme.nyc homepage"
      className="text-2xl font-black leading-none tracking-[-0.065em] text-white sm:text-3xl"
    >
      abtme.nyc
    </Link>
  );
  const action = isLoggedIn ? (
    <Button asChild className={ctaClass}>
      <a href="/edit">Dashboard →</a>
    </Button>
  ) : (
    <LoginWidget
      isSignup
      trigger={<Button className={ctaClass}>Get started</Button>}
    />
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b-2 border-white bg-[#151515] text-white">
      <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4">
        {/* Left: logo + primary links */}
        <div className="flex items-center gap-7">
          {home}
          <div className="hidden items-center gap-1 lg:flex">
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
                className="w-60 rounded-sm p-2"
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
                className="w-52 rounded-sm p-2"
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
          {!isLoggedIn && (
            <a className={cn(linkClass, 'hidden sm:block')} href="/login">
              Log in
            </a>
          )}
          {action}
          <button
            type="button"
            className="-mr-2 inline-flex items-center justify-center p-2.5 lg:hidden"
            onClick={() => setMobileMenuOpen(true)}
          >
            <span className="sr-only">Open main menu</span>
            <Bars3Icon className="size-6" aria-hidden="true" />
          </button>
        </div>
      </nav>

      <Dialog
        as="div"
        className="lg:hidden"
        open={mobileMenuOpen}
        onClose={setMobileMenuOpen}
      >
        <div className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Panel className="fixed inset-y-0 right-0 z-50 w-full overflow-y-auto bg-[#151515] px-4 py-3 text-white sm:max-w-sm">
          <div className="flex items-center gap-x-2">
            {home}
            <div className="ml-auto">{action}</div>
            <button
              type="button"
              className="-mr-2 p-2.5"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="sr-only">Close menu</span>
              <XMarkIcon className="size-6" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-6 flow-root">
            <div className="-my-6 divide-y divide-white">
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
                    className="block border-t-2 border-white py-3 text-2xl font-bold tracking-tight hover:text-[#ffcb05]"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              {!isLoggedIn && (
                <div className="py-6">
                  <a
                    href="/login"
                    className="block border-t-2 border-white py-3 text-2xl font-bold tracking-tight hover:text-[#ffcb05]"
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
