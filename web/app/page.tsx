'use client'

import Link from 'next/link'
import { Check, X, GitBranch, Shield, Zap, Clock, Github, ArrowRight, Terminal, DollarSign, Users } from 'lucide-react'

const features = [
  { icon: Shield, title: 'Security First', desc: 'Catches SQL injection, XSS, secrets, auth bypass — before they hit production' },
  { icon: GitBranch, title: 'Real Bugs', desc: 'Finds null derefs, missing awaits, race conditions, off-by-one errors' },
  { icon: Zap, title: 'Performance', desc: 'Flags N+1 queries, memory leaks, inefficient algorithms, bundle bloat' },
  { icon: Clock, title: '2-Minute Setup', desc: 'One GitHub Action line. No config required. Works on existing repos instantly' },
]

const pricing = [
  {
    name: 'Free',
    price: '$0',
    period: '/month',
    description: 'For open source & trying it out',
    features: ['10 reviews/month', 'Public repos only', 'Standard rules', 'Community support'],
    cta: 'Install Free',
    highlight: false,
  },
  {
    name: 'Pro',
    price: '$35',
    period: '/month',
    description: 'For solo devs & indie hackers',
    features: ['Unlimited reviews', 'Private repos', 'Custom rules', 'Ignore patterns', 'Priority support'],
    cta: 'Start Free Trial',
    highlight: true,
  },
  {
    name: 'Team',
    price: '$30',
    period: '/seat/month',
    description: 'For teams (5+ seats)',
    features: ['Everything in Pro', 'SSO & audit logs', 'Team dashboard', 'Seat management', 'Dedicated support'],
    cta: 'Contact Sales',
    highlight: false,
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-800 sticky top-0 bg-gray-50/80 dark:bg-gray-950/80 backdrop-blur-sm z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Shield className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              <span className="text-xl font-bold">Claude Review</span>
            </div>
            <nav className="hidden md:flex items-center gap-8 text-sm">
              <Link href="#features" className="hover:text-blue-600 dark:hover:text-blue-400">Features</Link>
              <Link href="#pricing" className="hover:text-blue-600 dark:hover:text-blue-400">Pricing</Link>
              <Link href="/docs" className="hover:text-blue-600 dark:hover:text-blue-400">Docs</Link>
            </nav>
            <div className="flex items-center gap-4">
              <Link href="https://github.com/apps/claude-review" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm hover:text-blue-600 dark:hover:text-blue-400">
                <Github className="w-4 h-4" />
                GitHub App
              </Link>
              <Link href="https://scontent.fbho4-1.fna.fbcdn.net/v/t1.15752-9/950698143_1919828186123589_4525403157492140549_n.jpg?stp=dst-jpg_s960x960_tt6&_nc_cat=108&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=9f807c&_nc_ohc=uxDpUvZK5l0Q7kNvwEvEWt4&_nc_oc=Ado73AGZ23xACpv-VIMnF6kiv4SR0FDBr4zqPqdmSya3_GhADWzo32eFMxHazXX7VeUegM-sU1gOeQRZLSgaquvP&_nc_zt=23&_nc_ht=scontent.fbho4-1.fna&_nc_ss=7b7a8&oh=03_Q7cD7AF_LEk8Nej6vN_lSsRERLibQnbdGcmDkGN_5B23QJnQ8g&oe=6B4C54E8" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                Scan QR Code to Pay
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-20 sm:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight mb-6">
            Code review for teams that don&apos;t have a senior dev
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-10">
            AI-powered GitHub Action that catches bugs, security issues, and performance problems on every PR.
            <br />$35/mo. 2-minute install. No credit card to start.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link
              href="https://github.com/apps/claude-review"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-lg text-lg font-medium hover:bg-blue-700 transition-colors"
            >
              <Github className="w-5 h-5" />
              Install GitHub App
            </Link>
            <Link
              href="#demo"
              className="inline-flex items-center gap-2 px-8 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 rounded-lg text-lg font-medium hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              See Demo
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
          <p className="mt-6 text-sm text-gray-500 dark:text-gray-400">
            14-day free trial · No credit card · Cancel anytime
          </p>
        </div>
      </section>

      {/* Demo */}
      <section id="demo" className="py-20 bg-white dark:bg-gray-900 border-y border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">What a review looks like</h2>
          <div className="bg-gray-900 dark:bg-gray-950 rounded-xl overflow-hidden border border-gray-700">
            {/* PR Header */}
            <div className="px-6 py-4 border-b border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <GitBranch className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="font-mono text-green-400">#247</p>
                  <p className="text-white font-medium">Fix SQL injection in login endpoint</p>
                </div>
              </div>
              <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 text-sm rounded-full">Changes requested</span>
            </div>

            {/* File Review */}
            <div className="p-6 overflow-x-auto">
              <div className="font-mono text-sm space-y-4">
                <div className="flex items-center gap-2 text-gray-400 mb-2">
                  <span>src/auth/login.ts</span>
                  <span className="px-2 py-0.5 bg-red-500/20 text-red-400 rounded text-xs">Critical</span>
                </div>
                <pre className="bg-gray-800 rounded-lg p-4 overflow-x-auto"><code>{`  44 | export async function login(email, password) {
  45 |   const user = await db.query(
  46 |     \`SELECT * FROM users WHERE email = '\${email}'\`
  47 |   )
  48 |   return user
}`}</code></pre>
                <div className="bg-red-500/10 border-l-4 border-red-500 rounded-r-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                    <span className="font-medium text-red-400">Line 46</span>
                    <span className="text-gray-500">sql-injection</span>
                  </div>
                  <p className="text-gray-300 mb-2">SQL injection: user input directly concatenated into query. Use parameterized queries.</p>
                  <pre className="bg-gray-800 rounded p-2 text-green-400 text-xs"><code>{`const query = 'SELECT * FROM users WHERE email = $1'
await db.query(query, [email])`}</code></pre>
                </div>

                <div className="flex items-center gap-2 text-gray-400 mt-6 mb-2">
                  <span>src/api/users.ts</span>
                  <span className="px-2 py-0.5 bg-orange-500/20 text-orange-400 rounded text-xs">High</span>
                </div>
                <pre className="bg-gray-800 rounded-lg p-4 overflow-x-auto"><code>{`  10 | export async function getUser(id: string) {
  11 |   const data = fetch(\`/api/users/\${id}\`).then(r => r.json())
  12 |   return data.name
}`}</code></pre>
                <div className="bg-orange-500/10 border-l-4 border-orange-500 rounded-r-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                    <span className="font-medium text-orange-400">Line 11</span>
                    <span className="text-gray-500">missing-await</span>
                  </div>
                  <p className="text-gray-300 mb-2">Missing await — fetch returns a Promise, not the data. Function returns a Promise instead of the name.</p>
                  <pre className="bg-gray-800 rounded p-2 text-green-400 text-xs"><code>{`const data = await fetch(\`/api/users/\${id}\`).then(r => r.json())
return data.name`}</code></pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Why devs choose Claude Review</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <div key={i} className="p-6 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-blue-500/50 transition-colors">
                <f.icon className="w-10 h-10 text-blue-600 dark:text-blue-400 mb-4" />
                <h3 className="text-xl font-semibold mb-2">{f.title}</h3>
                <p className="text-gray-600 dark:text-gray-300">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-white dark:bg-gray-900 border-y border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">2 minutes to better code</h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">1</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Install GitHub App</h3>
              <p className="text-gray-600 dark:text-gray-300">Click install, select repos. Done.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">2</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Add Action</h3>
              <p className="text-gray-600 dark:text-gray-300">One line in your workflow. No secrets needed for public repos.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">3</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Push Code</h3>
              <p className="text-gray-600 dark:text-gray-300">Every PR gets reviewed. Fix issues. Ship confidently.</p>
            </div>
          </div>

          {/* Action snippet */}
          <div className="mt-12 max-w-2xl mx-auto">
            <p className="text-center text-gray-600 dark:text-gray-300 mb-4">Add to <code className="font-mono">.github/workflows/review.yml</code>:</p>
            <pre className="bg-gray-900 dark:bg-gray-950 rounded-xl p-6 overflow-x-auto border border-gray-700"><code className="text-green-400 text-sm">{`name: Code Review
on:
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: yourusername/claude-review@v1
        with:
          token: \${{ secrets.GITHUB_TOKEN }}
          api-url: https://your-worker.workers.dev
          api-key: \${{ secrets.CLAUDE_REVIEW_API_KEY }}`}</code></pre>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-4">Simple, fair pricing</h2>
          <p className="text-center text-gray-600 dark:text-gray-300 mb-12 max-w-2xl mx-auto">
            Start free. Upgrade when you need more. No per-review charges. No surprises.
          </p>
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {pricing.map((p, i) => (
              <div
                key={i}
                className={`p-6 rounded-2xl border ${
                  p.highlight
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-lg shadow-blue-500/10'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900'
                } relative`}
              >
                {p.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-blue-600 text-white text-sm font-medium rounded-full">
                    Most Popular
                  </div>
                )}
                <h3 className="text-xl font-bold mb-1">{p.name}</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">{p.description}</p>
                <div className="mb-6">
                  <span className="text-4xl font-bold">{p.price}</span>
                  <span className="text-gray-500 dark:text-gray-400">{p.period}</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {p.features.map((f, j) => (
                    <li key={j} className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                      <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="https://scontent.fbho4-1.fna.fbcdn.net/v/t1.15752-9/950698143_1919828186123589_4525403157492140549_n.jpg?stp=dst-jpg_s960x960_tt6&_nc_cat=108&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=9f807c&_nc_ohc=uxDpUvZK5l0Q7kNvwEvEWt4&_nc_oc=Ado73AGZ23xACpv-VIMnF6kiv4SR0FDBr4zqPqdmSya3_GhADWzo32eFMxHazXX7VeUegM-sU1gOeQRZLSgaquvP&_nc_zt=23&_nc_ht=scontent.fbho4-1.fna&_nc_ss=7b7a8&oh=03_Q7cD7AF_LEk8Nej6vN_lSsRERLibQnbdGcmDkGN_5B23QJnQ8g&oe=6B4C54E8"
                  target="_blank"
                  className={`w-full py-3 px-4 rounded-lg text-center font-medium transition-colors ${
                    p.highlight
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'border-2 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-blue-600 dark:bg-blue-700">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to catch bugs before production?</h2>
          <p className="text-blue-100 mb-8">Join 500+ devs getting AI code review on every PR. Free for 14 days.</p>
          <Link
            href="https://github.com/apps/claude-review"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-8 py-3 bg-white text-blue-600 rounded-lg text-lg font-medium hover:bg-blue-50 transition-colors"
          >
            <Github className="w-5 h-5" />
            Install Free
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                <span className="font-bold">Claude Review</span>
              </div>
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                AI code review for every PR. Catch bugs, security issues, and performance problems before they ship.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-gray-500 dark:text-gray-400">
                <li><Link href="#features" className="hover:text-blue-600 dark:hover:text-blue-400">Features</Link></li>
                <li><Link href="#pricing" className="hover:text-blue-600 dark:hover:text-blue-400">Pricing</Link></li>
                <li><Link href="/docs" className="hover:text-blue-600 dark:hover:text-blue-400">Documentation</Link></li>
                <li><Link href="/changelog" className="hover:text-blue-600 dark:hover:text-blue-400">Changelog</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-gray-500 dark:text-gray-400">
                <li><Link href="/about" className="hover:text-blue-600 dark:hover:text-blue-400">About</Link></li>
                <li><Link href="/blog" className="hover:text-blue-600 dark:hover:text-blue-400">Blog</Link></li>
                <li><Link href="/careers" className="hover:text-blue-600 dark:hover:text-blue-400">Careers</Link></li>
                <li><Link href="/contact" className="hover:text-blue-600 dark:hover:text-blue-400">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-gray-500 dark:text-gray-400">
                <li><Link href="/privacy" className="hover:text-blue-600 dark:hover:text-blue-400">Privacy</Link></li>
                <li><Link href="/terms" className="hover:text-blue-600 dark:hover:text-blue-400">Terms</Link></li>
                <li><Link href="/security" className="hover:text-blue-600 dark:hover:text-blue-400">Security</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-800 text-center text-sm text-gray-500 dark:text-gray-400">
            Built with Claude · Not affiliated with Anthropic or GitHub
          </div>
        </div>
      </footer>
    </div>
  )
}