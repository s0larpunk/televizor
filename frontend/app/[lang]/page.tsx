'use client';

import { useEffect, useRef, Suspense, useState } from 'react';
import LoginForm from '@/components/LoginForm';
import Footer from '@/components/Footer';
import { useLocale } from '@/contexts/LocaleContext';
import { api, type SubscriptionStatus } from '@/lib/api';

import Navbar from '@/components/Navbar';
import Navigation from '@/components/Navigation';

export default function LandingPage() {
  const { t } = useLocale();
  const loginRef = useRef<HTMLDivElement>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const scrollToLogin = () => {
    loginRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    checkAuth();
    if (window.location.hash === '#login') {
      // Small delay to ensure render
      setTimeout(scrollToLogin, 100);
    }
  }, []);

  const checkAuth = async () => {
    try {
      const { authenticated } = await api.checkAuthStatus();
      setIsAuthenticated(authenticated);
      if (authenticated) {
        try {
          const sub = await api.getSubscription();
          setSubscription(sub);
        } catch (e) {
          console.error("Failed to load subscription", e);
        }
      }
    } catch (e) {
      console.error("Auth check failed", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-white overflow-x-hidden">
      {/* Navbar */}
      {isAuthenticated ? (
        <Navigation subscription={subscription} />
      ) : (
        <Navbar />
      )}

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
          {/* Background Gradients */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] max-w-full h-[600px] bg-indigo-600/20 rounded-full blur-[120px] -z-10" />
          <div className="absolute bottom-0 right-0 w-[800px] max-w-full h-[600px] bg-purple-600/10 rounded-full blur-[100px] -z-10" />

          <div className="container mx-auto px-6 text-center">
            <h1 className="text-5xl lg:text-7xl font-bold mb-8 leading-tight">
              {t('landing.hero.title')}
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed">
              {t('landing.hero.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={scrollToLogin}
                className="px-8 py-4 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold shadow-lg shadow-indigo-500/25 transition-all hover:scale-105"
              >
                {t('landing.hero.getStarted')}
              </button>
              <a
                href="https://github.com/s0larpunk/televizor"
                target="_blank"
                rel="noopener noreferrer"
                className="px-8 py-4 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-medium transition-colors flex items-center gap-2 group"
              >
                <svg className="w-5 h-5 text-gray-400 group-hover:text-white transition-colors" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                </svg>
                {t('landing.hero.openSource')}
              </a>
            </div>

            {/* Hero Image Mockup */}
            <div className="mt-20 mx-auto max-w-5xl rounded-xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden relative group">
              {/* Browser Header */}
              <div className="bg-slate-950 px-4 py-3 border-b border-slate-800 flex items-center gap-2">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/20" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/20" />
                  <div className="w-3 h-3 rounded-full bg-green-500/20" />
                </div>
                <div className="ml-4 px-3 py-1 rounded-md bg-slate-900 text-xs text-slate-500 flex-1 text-center font-mono border border-slate-800/50">
                  televizor.app/feed
                </div>
              </div>

              {/* App Interface */}
              <div className="flex h-[400px] lg:h-[500px]">
                {/* Sidebar */}
                <div className="w-64 bg-slate-900/50 border-r border-slate-800 p-4 hidden md:block">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">My Feeds</div>
                  <div className="space-y-1">
                    <div className="px-3 py-2 rounded-lg bg-indigo-500/10 text-indigo-400 font-medium flex items-center gap-3 border border-indigo-500/20">
                      <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
                      Tech News
                    </div>
                    <div className="px-3 py-2 rounded-lg hover:bg-slate-800 text-slate-400 flex items-center gap-3 transition-colors cursor-default">
                      <span className="w-2 h-2 rounded-full bg-slate-600"></span>
                      Crypto Updates
                    </div>
                    <div className="px-3 py-2 rounded-lg hover:bg-slate-800 text-slate-400 flex items-center gap-3 transition-colors cursor-default">
                      <span className="w-2 h-2 rounded-full bg-slate-600"></span>
                      Design Inspo
                    </div>
                  </div>

                  <div className="mt-8 text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Sources</div>
                  <div className="space-y-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="flex items-center gap-2 opacity-50">
                        <div className="w-4 h-4 rounded bg-slate-700" />
                        <div className="h-2 w-20 bg-slate-700 rounded" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Main Feed */}
                <div className="flex-1 bg-slate-950 p-6 overflow-hidden relative">
                  <div className="max-w-2xl mx-auto space-y-6">
                    {/* Post 1 */}
                    <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 shadow-sm">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-sm">TN</div>
                        <div>
                          <div className="font-medium text-slate-200 text-sm">Tech News Daily</div>
                          <div className="text-xs text-slate-500">10:42 AM</div>
                        </div>
                      </div>
                      <div className="h-40 bg-slate-800 rounded-lg mb-3 w-full overflow-hidden relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-700 opacity-50" />
                      </div>
                      <div className="space-y-2">
                        <div className="h-4 bg-slate-800 rounded w-3/4" />
                        <div className="h-4 bg-slate-800 rounded w-1/2" />
                      </div>
                    </div>

                    {/* Post 2 */}
                    <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 shadow-sm opacity-75">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400 font-bold text-sm">D</div>
                        <div>
                          <div className="font-medium text-slate-200 text-sm">Design Weekly</div>
                          <div className="text-xs text-slate-500">10:30 AM</div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="h-4 bg-slate-800 rounded w-full" />
                        <div className="h-4 bg-slate-800 rounded w-5/6" />
                        <div className="h-4 bg-slate-800 rounded w-4/6" />
                      </div>
                    </div>
                  </div>

                  {/* Fade out bottom */}
                  <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Problem Section */}
        <section className="py-20 bg-slate-900/50">
          <div className="container mx-auto px-6">
            <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
              <div className="lg:w-1/2 text-center lg:text-left">
                <h2 className="text-3xl lg:text-4xl font-bold mb-6">
                  {t('landing.problem.title')}
                </h2>
                <p className="text-gray-400 text-lg mb-6 leading-relaxed">
                  {t('landing.problem.text1')}
                </p>
                <p className="text-gray-400 text-lg mb-8 leading-relaxed">
                  {t('landing.problem.text2')}
                </p>
                <div className="flex items-center justify-center lg:justify-start gap-4 text-indigo-400 font-medium">
                  <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center">
                    <span className="text-xl">🤔</span>
                  </div>
                  <span>{t('landing.problem.familiar')}</span>
                </div>
              </div>
              <div className="lg:w-1/2">
                {/* Problem Visual Mockup */}
                <div className="relative mx-auto max-w-sm">
                  {/* Phone Frame */}
                  <div className="bg-slate-900 rounded-[2.5rem] border-8 border-slate-800 shadow-2xl overflow-hidden h-[500px] relative">
                    {/* Notch */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-800 rounded-b-xl z-20"></div>

                    {/* App Header */}
                    <div className="bg-slate-800 pt-10 pb-4 px-6 mb-2">
                      <div className="h-6 w-24 bg-slate-700 rounded-full"></div>
                    </div>

                    {/* Chat List */}
                    <div className="p-4 space-y-3">
                      {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
                          <div className="w-12 h-12 rounded-full bg-slate-700 flex-shrink-0 relative">
                            {/* Online indicator */}
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-800"></div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="h-4 bg-slate-700 rounded w-24 mb-2"></div>
                            <div className="h-3 bg-slate-700/50 rounded w-32"></div>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <div className="text-[10px] text-slate-500">12:4{i}</div>
                            <div className="min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-lg shadow-red-500/20">
                              {i * 42 + 7}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Gradient Overlay for "Anxiety" */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent z-10 flex items-end justify-center pb-12">
                      <div className="px-6 py-2 bg-red-500/10 border border-red-500/20 backdrop-blur-md rounded-full text-red-400 font-medium text-sm animate-bounce">
                        {t('landing.problem.anxiety')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Nostalgia Section */}
        <section className="py-24">
          <div className="container mx-auto px-6 text-center">
            <h2 className="text-3xl lg:text-4xl font-bold mb-8">
              {t('landing.nostalgia.title')}
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto mb-16">
              {t('landing.nostalgia.text')}
            </p>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                { title: t('landing.nostalgia.chronological.title'), icon: 'clock', desc: t('landing.nostalgia.chronological.desc') },
                { title: t('landing.nostalgia.noAlgo.title'), icon: 'sparkles', desc: t('landing.nostalgia.noAlgo.desc') },
                { title: t('landing.nostalgia.singleView.title'), icon: 'view', desc: t('landing.nostalgia.singleView.desc') },
              ].map((item, i) => (
                <div key={i} className="p-8 rounded-2xl bg-slate-900 border border-white/5 hover:border-indigo-500/30 transition-colors">
                  <div className="w-14 h-14 mx-auto mb-6 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                    {item.icon === 'clock' && (
                      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    )}
                    {item.icon === 'sparkles' && (
                      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                      </svg>
                    )}
                    {item.icon === 'view' && (
                      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                      </svg>
                    )}
                  </div>
                  <h3 className="text-xl font-bold mb-3">{item.title}</h3>
                  <p className="text-gray-400">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Solution Section */}
        <section className="py-20 bg-gradient-to-b from-indigo-900/20 to-slate-950">
          <div className="container mx-auto px-6">
            <div className="flex flex-col lg:flex-row-reverse items-center gap-12 lg:gap-16">
              <div className="lg:w-1/2 text-center lg:text-left">
                <div className="inline-block px-4 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-sm font-medium mb-6">
                  {t('landing.solution.tag')}
                </div>
                <h2 className="text-3xl lg:text-4xl font-bold mb-6">
                  {t('landing.solution.title')}
                </h2>
                <p className="text-gray-400 text-lg mb-8 leading-relaxed">
                  {t('landing.solution.text')}
                </p>

                <ul className="space-y-4 inline-block text-left">
                  {[
                    t('landing.solution.features.unified'),
                    t('landing.solution.features.filter'),
                    t('landing.solution.features.group'),
                    t('landing.solution.features.readonly'),
                    t('landing.solution.features.existing')
                  ].map((feature, i) => (
                    <li key={i} className="flex items-center gap-3 text-gray-300">
                      <svg className="w-5 h-5 text-green-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="lg:w-1/2">
                {/* Solution Visual Mockup */}
                <div className="relative rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden h-[400px] group">
                  {/* Header */}
                  <div className="bg-slate-950/50 backdrop-blur-sm border-b border-slate-800 p-4 flex items-center justify-between sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                      </div>
                      <span className="font-medium text-slate-200">My Daily Feed</span>
                    </div>
                    <div className="text-xs text-slate-500">Updated just now</div>
                  </div>

                  {/* Feed Content */}
                  <div className="p-6 space-y-6 overflow-y-auto h-full pb-20">
                    {/* Post 1 */}
                    <div className="flex gap-4">
                      <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex-shrink-0 flex items-center justify-center text-emerald-500 font-bold text-sm">F</div>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-300">Finance News</span>
                          <span className="text-xs text-slate-500">• 2m ago</span>
                        </div>
                        <p className="text-sm text-slate-400 leading-relaxed">
                          Market update: Bitcoin surges past $100k as institutional adoption reaches new heights. Here's what you need to know about the latest rally.
                        </p>
                      </div>
                    </div>

                    {/* Post 2 */}
                    <div className="flex gap-4">
                      <div className="w-10 h-10 rounded-full bg-orange-500/10 flex-shrink-0 flex items-center justify-center text-orange-500 font-bold text-sm">A</div>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-300">Art Daily</span>
                          <span className="text-xs text-slate-500">• 15m ago</span>
                        </div>
                        <div className="aspect-video rounded-lg bg-slate-800 w-full relative overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-purple-500/10"></div>
                        </div>
                      </div>
                    </div>

                    {/* Post 3 */}
                    <div className="flex gap-4 opacity-50">
                      <div className="w-10 h-10 rounded-full bg-blue-500/10 flex-shrink-0 flex items-center justify-center text-blue-500 font-bold text-sm">T</div>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-300">Tech Insider</span>
                          <span className="text-xs text-slate-500">• 1h ago</span>
                        </div>
                        <div className="h-4 bg-slate-800 rounded w-3/4"></div>
                      </div>
                    </div>
                  </div>

                  {/* Fade Overlay */}
                  <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-slate-900 to-transparent pointer-events-none"></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Login Section */}
        <section id="login-section" ref={loginRef} className="py-24 relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] max-w-full h-[800px] bg-indigo-600/10 rounded-full blur-[120px] -z-10" />

          <div className="container mx-auto px-6">
            <div className="max-w-4xl mx-auto text-center mb-12">
              <h2 className="text-3xl lg:text-4xl font-bold mb-4">
                {t('landing.login.title')}
              </h2>
              <p className="text-gray-400">
                {t('landing.login.text')}
              </p>
            </div>

            <Suspense fallback={<div className="text-center text-gray-400">{t('landing.login.loading')}</div>}>
              <LoginForm />
            </Suspense>
          </div>
        </section>

      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
