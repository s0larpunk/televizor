'use client';

import { useEffect, useRef, Suspense, useState, useCallback } from 'react';
import LoginForm from '@/components/LoginForm';
import Footer from '@/components/Footer';
import { useLocale } from '@/contexts/LocaleContext';
import { api } from '@/lib/api';

import Navbar from '@/components/Navbar';
import Navigation from '@/components/Navigation';

function useScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
          }
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll('.reveal, .reveal-start').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

function useNotificationFlood() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('flood-active');
          }
        });
      },
      { threshold: 0.3 }
    );
    const el = document.querySelector('.notification-flood');
    if (el) observer.observe(el);
    return () => observer.disconnect();
  }, []);
}

const FEED_MESSAGES = [
  { initials: 'TI', name: 'Tech Insider', text: 'Breaking: EU passes new open-source mandate for government software', color: 'accent' },
  { initials: 'CA', name: 'Crypto Alpha', text: 'ETH layer 2 fees hit all-time low — here\'s what it means for DeFi', color: 'success' },
  { initials: 'DW', name: 'Design Weekly', text: 'Variable fonts are replacing static weights in every major design system', color: 'warning' },
  { initials: 'OW', name: 'OSINT Watch', text: 'New satellite imagery analysis tools released by ESA for public use', color: 'danger' },
  { initials: 'MK', name: 'Markets Live', text: 'Asian markets open higher as trade talks resume between US and China', color: 'accent' },
  { initials: 'AI', name: 'AI Updates', text: 'Meta releases new open-weight model with 405B parameters', color: 'success' },
  { initials: 'BN', name: 'Breaking News', text: 'Undersea cable disruption causes internet outages across three countries', color: 'danger' },
  { initials: 'SC', name: 'Science Hour', text: 'JWST captures first direct image of exoplanet atmosphere composition', color: 'warning' },
  { initials: 'PL', name: 'Politics Daily', text: 'New digital privacy bill reaches committee vote next week', color: 'accent' },
  { initials: 'GN', name: 'Gaming News', text: 'Unreal Engine 6 early access announced for registered developers', color: 'success' },
  { initials: 'FW', name: 'Finance Watch', text: 'Central bank signals rate pause through end of Q3', color: 'warning' },
  { initials: 'SP', name: 'Sports Wire', text: 'Formula 1 announces three new street circuits for 2027 calendar', color: 'danger' },
  { initials: 'TI', name: 'Tech Insider', text: 'Linux kernel 7.0 release candidate drops with major Rust integration', color: 'accent' },
  { initials: 'CA', name: 'Crypto Alpha', text: 'Solana DEX volume surpasses Ethereum for the third consecutive week', color: 'success' },
  { initials: 'OW', name: 'OSINT Watch', text: 'Geolocation challenge: identify this power grid from overhead imagery', color: 'danger' },
  { initials: 'AI', name: 'AI Updates', text: 'Anthropic publishes new alignment research on constitutional AI v3', color: 'success' },
  { initials: 'MK', name: 'Markets Live', text: 'Oil prices jump 4% on supply disruption reports from Middle East', color: 'accent' },
  { initials: 'BN', name: 'Breaking News', text: 'Major cybersecurity incident reported at European banking consortium', color: 'danger' },
  { initials: 'DW', name: 'Design Weekly', text: 'Apple announces sweeping design language changes at WWDC preview', color: 'warning' },
  { initials: 'SC', name: 'Science Hour', text: 'CRISPR gene therapy receives FDA approval for sickle cell treatment', color: 'warning' },
];

function HeroFeed() {
  const feedRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState(FEED_MESSAGES.slice(0, 3));
  const indexRef = useRef(3);

  useEffect(() => {
    const interval = setInterval(() => {
      const nextMsg = FEED_MESSAGES[indexRef.current % FEED_MESSAGES.length];
      indexRef.current += 1;
      setMessages(prev => [nextMsg, ...prev].slice(0, 10));

      // Auto-scroll to top
      if (feedRef.current) {
        feedRef.current.scrollTop = 0;
      }
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="lg:w-1/2 w-full">
      <div className="crt-overlay rounded-md bg-surface-1 border border-surface-3 overflow-hidden">
        {/* Header bar */}
        <div className="px-4 py-3 border-b border-surface-3 flex items-center justify-between">
          <span className="font-[family-name:var(--font-display)] text-sm font-600 text-text-secondary">My Daily Feed</span>
          <span className="text-xs text-text-tertiary">{messages.length} messages</span>
        </div>

        <div ref={feedRef} className="max-h-[340px] overflow-y-auto feed-scroll divide-y divide-surface-3">
          {messages.map((msg, i) => (
            <div key={`${indexRef.current}-${i}`} className={`px-5 py-4 flex gap-4 ${i === 0 ? 'feed-new-post' : ''}`}>
              <div className={`w-8 h-8 rounded-md bg-${msg.color}/15 flex-shrink-0 flex items-center justify-center text-${msg.color} font-600 text-xs`}>{msg.initials}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="text-sm font-500 text-text-primary">{msg.name}</span>
                  <span className="text-xs text-text-tertiary">{i === 0 ? 'now' : i === 1 ? 'just now' : `${i * 3}m`}</span>
                </div>
                <p className="text-sm text-text-secondary leading-relaxed">{msg.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { t, locale } = useLocale();
  const loginRef = useRef<HTMLDivElement>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useScrollReveal();
  useNotificationFlood();

  const scrollToLogin = () => {
    loginRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    checkAuth();
    if (window.location.hash === '#login') {
      setTimeout(scrollToLogin, 100);
    }
  }, []);

  const checkAuth = async () => {
    try {
      const { authenticated } = await api.checkAuthStatus();
      setIsAuthenticated(authenticated);
    } catch (e) {
      console.error("Auth check failed", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-0 text-text-primary overflow-x-hidden">
      {isAuthenticated ? <Navigation subscription={null} /> : <Navbar />}

      <main className="flex-grow">
        {/* ===== 1. HERO ===== */}
        <section className="pt-24 pb-16 lg:pt-40 lg:pb-24">
          <div className="container mx-auto px-6">
            <div className="flex flex-col lg:flex-row items-start gap-12 lg:gap-20">
              <div className="lg:w-1/2">
                <h1 className="reveal font-[family-name:var(--font-display)] text-4xl lg:text-6xl font-700 leading-[1.1] tracking-tight mb-6 text-center lg:text-start">
                  {t('landing.hero.title')}
                </h1>
                <p className="reveal text-lg text-text-secondary max-w-lg mb-10 leading-relaxed text-center lg:text-start mx-auto lg:mx-0">
                  {t('landing.hero.subtitle')}
                </p>
                <div className="reveal flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  {isAuthenticated ? (
                    <a href={`/${locale}/dashboard`} className="btn btn-primary px-7 py-3 font-600 text-center">
                      {t('landing.hero.goToDashboard')}
                    </a>
                  ) : (
                    <button onClick={scrollToLogin} className="btn btn-primary px-7 py-3 font-600 text-center">
                      {t('landing.hero.getStarted')}
                    </button>
                  )}
                  <a
                    href="https://github.com/s0larpunk/televizor"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-7 py-3 rounded-md bg-surface-2 hover:bg-surface-3 text-text-secondary hover:text-text-primary transition-colors flex items-center justify-center gap-2 border border-surface-3 font-500"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                    </svg>
                    {t('landing.hero.openSource')}
                  </a>
                </div>
              </div>

              {/* Feed mockup — streaming */}
              <HeroFeed />
            </div>
          </div>
        </section>

        {/* ===== 2. PROBLEM ===== */}
        <section className="py-20 border-t border-surface-3">
          <div className="container mx-auto px-6">
            <div className="flex flex-col lg:flex-row items-start gap-12 lg:gap-20">
              {/* Left side: stat + text */}
              <div className="lg:w-1/2">
                <div className="flex items-baseline gap-4 mb-6">
                  <div className="reveal-start font-[family-name:var(--font-display)] text-7xl lg:text-8xl font-800 text-accent/80 leading-none">
                    99+
                  </div>
                  <p className="reveal text-lg text-text-secondary leading-relaxed">
                    {t('landing.problem.anxiety')}
                  </p>
                </div>

                <h2 className="reveal font-[family-name:var(--font-display)] text-2xl lg:text-3xl font-700 mb-6 leading-tight">
                  {t('landing.problem.title')}
                </h2>
                <p className="reveal text-text-secondary text-base mb-5 leading-relaxed max-w-xl">
                  {t('landing.problem.text1')}
                </p>
                <p className="reveal text-text-secondary text-base leading-relaxed max-w-xl">
                  {t('landing.problem.text2')}
                </p>
              </div>

              {/* Notification flood */}
              <div className="lg:w-1/2 w-full flex justify-center">
                <div className="notification-flood w-full max-w-[340px] lg:max-w-none">
                  {[
                    { initials: 'CN', name: 'Crypto News', badge: '34' },
                    { initials: 'TI', name: 'Tech Insider', badge: '12' },
                    { initials: 'FW', name: 'Finance Watch', badge: '8' },
                    { initials: 'AI', name: 'AI Updates', badge: '21' },
                    { initials: 'BN', name: 'Breaking News', badge: '99' },
                    { initials: 'DW', name: 'Design Weekly', badge: '5' },
                    { initials: 'OS', name: 'OSINT Feed', badge: '17' },
                    { initials: 'MK', name: 'Markets Live', badge: '43' },
                    { initials: 'PL', name: 'Politics Daily', badge: '28' },
                    { initials: 'SC', name: 'Science Hour', badge: '7' },
                    { initials: 'GN', name: 'Gaming News', badge: '15' },
                    { initials: 'SP', name: 'Sports Wire', badge: '9' },
                  ].map((n, i) => (
                    <div key={i} className="notification-card">
                      <div className="notif-badge">{n.badge}</div>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-surface-3 flex items-center justify-center text-[10px] font-600 text-text-secondary flex-shrink-0">{n.initials}</div>
                        <span className="text-xs font-500 text-text-primary truncate">{n.name}</span>
                      </div>
                      <div className="mt-1.5 h-2 bg-surface-3 rounded-sm w-[80%]" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===== 3. SOLUTION ===== */}
        <section className="py-20 border-t border-surface-3 bg-surface-1">
          <div className="container mx-auto px-6">
            <div className="max-w-2xl">
              <span className="reveal text-xs font-600 uppercase tracking-wider text-accent mb-4 block">
                {t('landing.solution.tag')}
              </span>
              <h2 className="reveal font-[family-name:var(--font-display)] text-2xl lg:text-3xl font-700 mb-6 leading-tight">
                {t('landing.solution.title')}
              </h2>
              <p className="reveal text-text-secondary text-base mb-8 leading-relaxed max-w-lg">
                {t('landing.solution.text')}
              </p>

              <ul className="space-y-3 reveal">
                {[
                  t('landing.solution.features.unified'),
                  t('landing.solution.features.filter'),
                  t('landing.solution.features.group'),
                  t('landing.solution.features.readonly'),
                  t('landing.solution.features.existing')
                ].map((feature, i) => (
                  <li key={i} className="feature-item flex items-baseline gap-3 text-text-secondary text-sm">
                    <span className="feature-bullet mt-1.5" />
                    {feature}
                  </li>
                ))}
              </ul>

              {isAuthenticated ? (
                <a href={`/${locale}/dashboard`} className="reveal btn btn-primary px-7 py-3 font-600 mt-8 inline-block">
                  {t('landing.hero.goToDashboard')}
                </a>
              ) : (
                <button onClick={scrollToLogin} className="reveal btn btn-primary px-7 py-3 font-600 mt-8">
                  {t('landing.hero.getStarted')}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ===== 4. HOW IT WORKS ===== */}
        <section className="py-20 border-t border-surface-3">
          <div className="container mx-auto px-6">
            <h2 className="reveal font-[family-name:var(--font-display)] text-2xl lg:text-3xl font-700 mb-12 leading-tight">
              {t('landing.howItWorks.title')}
            </h2>
            <div className="grid md:grid-cols-3 gap-8 reveal-stagger">
              {[
                { num: '01', title: t('landing.howItWorks.step1.title'), desc: t('landing.howItWorks.step1.desc') },
                { num: '02', title: t('landing.howItWorks.step2.title'), desc: t('landing.howItWorks.step2.desc') },
                { num: '03', title: t('landing.howItWorks.step3.title'), desc: t('landing.howItWorks.step3.desc') },
              ].map((step) => (
                <div key={step.num} className="reveal">
                  <span className="font-[family-name:var(--font-display)] text-5xl font-800 text-accent/80 leading-none">{step.num}</span>
                  <h3 className="font-[family-name:var(--font-display)] text-lg font-600 mt-3 mb-2">{step.title}</h3>
                  <p className="text-text-secondary text-sm leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== 5. TRUST + OPEN SOURCE ===== */}
        <section className="py-20 border-t border-surface-3 bg-surface-1">
          <div className="container mx-auto px-6">
            <div className="max-w-3xl mb-16">
              <h2 className="reveal font-[family-name:var(--font-display)] text-2xl lg:text-3xl font-700 mb-4 leading-tight">
                {t('landing.trust.title')}
              </h2>
              <p className="reveal text-text-secondary text-base leading-relaxed max-w-xl">
                {t('landing.trust.subtitle')}
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-x-12 gap-y-10 reveal-stagger">
              {[
                { icon: '0', title: t('landing.trust.items.noStorage.title'), desc: t('landing.trust.items.noStorage.desc') },
                { icon: '1', title: t('landing.trust.items.openSource.title'), desc: t('landing.trust.items.openSource.desc') },
                { icon: '2', title: t('landing.trust.items.sessionOnly.title'), desc: t('landing.trust.items.sessionOnly.desc') },
                { icon: '3', title: t('landing.trust.items.selfHost.title'), desc: t('landing.trust.items.selfHost.desc') },
              ].map((item, i) => (
                <div key={i} className="reveal trust-card flex gap-4 p-4 rounded-md">
                  <div className="trust-icon w-10 h-10 rounded-md bg-accent/10 flex-shrink-0 flex items-center justify-center">
                    {i === 0 && (
                      <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    )}
                    {i === 1 && (
                      <svg className="w-5 h-5 text-accent" fill="currentColor" viewBox="0 0 24 24">
                        <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                      </svg>
                    )}
                    {i === 2 && (
                      <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    )}
                    {i === 3 && (
                      <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                      </svg>
                    )}
                  </div>
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-600 mb-1">{item.title}</h3>
                    <p className="text-text-secondary text-sm leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Open source CTA */}
            <div className="reveal mt-12 flex flex-col sm:flex-row items-start gap-4">
              <a href="https://github.com/s0larpunk/televizor" target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-surface-2 hover:bg-surface-3 text-text-secondary hover:text-text-primary transition-colors border border-surface-3 font-500 text-sm">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" /></svg>
                {t('landing.openSource.button')}
              </a>
              {isAuthenticated ? (
                <a href={`/${locale}/dashboard`} className="text-accent hover:text-accent-hover py-2.5 transition-colors font-500 text-sm">
                  {t('landing.hero.goToDashboard')} &rarr;
                </a>
              ) : (
                <button onClick={scrollToLogin} className="text-accent hover:text-accent-hover py-2.5 transition-colors font-500 text-sm">
                  {t('landing.hero.getStarted')} &rarr;
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ===== 6. PRICING TEASER ===== */}
        <section className="py-16 border-t border-surface-3">
          <div className="container mx-auto px-6">
            <div className="reveal max-w-2xl mx-auto text-center">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-700 mb-6">
                {t('landing.pricing.title')}
              </h2>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-6">
                <div className="px-5 py-4 rounded-md bg-surface-1 border border-surface-3 w-full sm:w-auto sm:flex-1 max-w-[260px]">
                  <span className="text-base font-600 text-text-primary">{t('landing.pricing.free.label')}</span>
                  <p className="text-sm text-text-secondary mt-1">{t('landing.pricing.free.desc')}</p>
                  <p className="text-xl font-700 text-text-primary mt-3">€0</p>
                </div>
                <div className="px-5 py-4 rounded-md bg-surface-1 border border-accent/30 w-full sm:w-auto sm:flex-1 max-w-[260px]">
                  <span className="text-base font-600 text-accent">{t('landing.pricing.basicLabel') || 'Premium Basic'}</span>
                  <p className="text-sm text-text-secondary mt-1">{t('landing.pricing.basicDesc') || 'Unlimited feeds, no filters'}</p>
                  <p className="text-xl font-700 text-text-primary mt-3">€2 <span className="text-sm text-text-tertiary font-normal">/ ₽200 / ⭐150</span></p>
                  <p className="text-xs text-text-tertiary">/mo</p>
                </div>
                <div className="px-5 py-4 rounded-md bg-surface-1 border-2 border-accent/50 w-full sm:w-auto sm:flex-1 max-w-[260px]">
                  <span className="text-base font-600 text-accent">{t('landing.pricing.advancedLabel') || 'Premium Advanced'}</span>
                  <p className="text-sm text-text-secondary mt-1">{t('landing.pricing.advancedDesc') || 'Unlimited feeds + all filters'}</p>
                  <p className="text-xl font-700 text-text-primary mt-3">€3 <span className="text-sm text-text-tertiary font-normal">/ ₽300 / ⭐250</span></p>
                  <p className="text-xs text-text-tertiary">/mo</p>
                </div>
              </div>

              {/* Payment method pills */}
              <div className="flex flex-wrap gap-2 justify-center mb-5">
                {[
                  { label: 'Stripe', icon: '💳' },
                  { label: 'Т-Банк', icon: '🏦' },
                  { label: 'Telegram Stars', icon: '⭐' },
                  { label: 'Crypto', icon: '₿' },
                ].map((m) => (
                  <span key={m.label} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-1 border border-surface-3 text-xs text-text-secondary">
                    <span>{m.icon}</span> {m.label}
                  </span>
                ))}
              </div>

              <p className="text-xs text-text-tertiary mb-4">{t('landing.pricing.trial')}</p>
              {isAuthenticated ? (
                <a href={`/${locale}/dashboard`} className="text-accent hover:text-accent-hover transition-colors font-500 text-sm">
                  {t('landing.hero.goToDashboard')} &rarr;
                </a>
              ) : (
                <button onClick={scrollToLogin} className="text-accent hover:text-accent-hover transition-colors font-500 text-sm">
                  {t('landing.pricing.cta') || 'Log in to explore plans'} &rarr;
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ===== 7. LOGIN ===== */}
        {!isAuthenticated && (
          <section id="login-section" ref={loginRef} className="py-24 border-t border-surface-3">
            <div className="container mx-auto px-6">
              <div className="reveal max-w-4xl mx-auto mb-12">
                <h2 className="font-[family-name:var(--font-display)] text-2xl lg:text-3xl font-700 mb-3 text-center">
                  {t('landing.login.title')}
                </h2>
                <p className="text-text-secondary text-center">
                  {t('landing.login.text')}
                </p>
              </div>

              <Suspense fallback={<div className="text-center text-text-tertiary">{t('landing.login.loading')}</div>}>
                <LoginForm />
              </Suspense>
            </div>
          </section>
        )}

      </main>

      <Footer />
    </div>
  );
}
