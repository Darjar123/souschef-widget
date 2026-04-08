import React from 'react';
import { Link } from 'react-router-dom';
import {
  Mic, Volume2, Bot, Code2, ChefHat,
  ArrowRight, CheckCircle2, Zap, Shield, Globe,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Volume2,
    title: 'Hands-Free Step Reading',
    desc: 'Automatically reads each cooking step aloud so you never have to touch your screen with messy hands.',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
  },
  {
    icon: Mic,
    title: 'Voice Command Control',
    desc: '"Play", "Pause", "Repeat", "Next step", "Go back" — control everything with your voice, just like Alexa.',
    color: 'text-brand-400',
    bg: 'bg-brand-500/10',
  },
  {
    icon: Bot,
    title: 'AI Ingredient Assistant',
    desc: 'Ask where to find miso paste or what to substitute for buttermilk. Claude AI answers in seconds.',
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
  },
  {
    icon: Code2,
    title: 'One-Line Embed',
    desc: 'Drop a single <script> tag onto any recipe site. Works with WordPress, Wix, Squarespace, and more.',
    color: 'text-green-400',
    bg: 'bg-green-500/10',
  },
  {
    icon: Zap,
    title: 'Auto Recipe Detection',
    desc: 'Reads Schema.org Recipe markup and common recipe plugins automatically — zero configuration needed.',
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
  },
  {
    icon: Shield,
    title: 'Privacy First',
    desc: 'Your API key lives on your own server. No data is stored or shared with third parties.',
    color: 'text-red-400',
    bg: 'bg-red-500/10',
  },
];

const COMMANDS = [
  { phrase: '"Start cooking"', action: 'Begins reading the first step aloud' },
  { phrase: '"Pause" / "Stop"', action: 'Pauses the current reading' },
  { phrase: '"Repeat" / "Say that again"', action: 'Repeats the current step' },
  { phrase: '"Next step"', action: 'Advances to the next step' },
  { phrase: '"Go back"', action: 'Returns to the previous step' },
  { phrase: '"Step 3"', action: 'Jumps directly to step 3' },
  { phrase: '"Show ingredients"', action: 'Opens the ingredients list' },
  { phrase: '"Ask about X"', action: 'Opens the AI ingredient chat' },
];

export default function Home() {
  return (
    <div className="pt-16">
      {/* Hero */}
      <section className="relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-brand-500/10 blur-[120px]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/15 border border-brand-500/30 text-brand-400 text-sm font-medium mb-8">
            <Globe size={14} />
            Embed on any recipe website in 60 seconds
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white mb-6 leading-tight">
            The AI cooking assistant
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-orange-300">
              your recipe site needs
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-xl text-gray-400 leading-relaxed mb-10">
            SousChef reads cooking steps aloud, listens to voice commands, and answers
            ingredient questions with AI — all as a lightweight embeddable widget.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/builder"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-semibold text-lg shadow-xl shadow-brand-500/30 hover:shadow-brand-400/30 transition-all"
            >
              Build Your Widget Free
              <ArrowRight size={20} />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-semibold text-lg border border-white/10 transition-all"
            >
              See How It Works
            </a>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto">
            {[
              { value: '< 10KB', label: 'Widget size' },
              { value: '8+', label: 'Voice commands' },
              { value: '1 line', label: 'To embed' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-2xl font-bold text-white">{stat.value}</div>
                <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">Everything your cooks need</h2>
          <p className="text-gray-400 text-lg max-w-xl mx-auto">
            Built for real kitchens — messy hands, loud environments, and all.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="p-6 rounded-2xl bg-white/5 border border-white/8 hover:border-white/15 hover:bg-white/7 transition-all group"
            >
              <div className={`w-10 h-10 rounded-xl ${f.bg} flex items-center justify-center mb-4`}>
                <f.icon className={f.color} size={20} />
              </div>
              <h3 className="font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-white/[0.02] border-y border-white/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">Up and running in 3 steps</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-10 relative">
            {[
              {
                step: '01',
                title: 'Configure Your Widget',
                desc: 'Choose your position, theme colour, voice speed, and paste your Claude API key.',
              },
              {
                step: '02',
                title: 'Copy the Embed Code',
                desc: 'Grab the one-line <script> snippet generated for your specific settings.',
              },
              {
                step: '03',
                title: 'Paste on Your Site',
                desc: 'Add it to your recipe pages. The widget auto-detects the recipe and activates.',
              },
            ].map((s) => (
              <div key={s.step} className="text-center relative">
                <div className="w-14 h-14 rounded-2xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center mx-auto mb-5">
                  <span className="text-brand-400 font-bold text-lg">{s.step}</span>
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{s.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Voice commands */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/15 border border-brand-500/30 text-brand-400 text-sm font-medium mb-6">
              <Mic size={14} />
              Voice Commands
            </div>
            <h2 className="text-4xl font-bold text-white mb-4">
              Cook completely hands-free
            </h2>
            <p className="text-gray-400 text-lg leading-relaxed mb-8">
              SousChef understands natural language. No wake word required — just tap the mic
              once and speak. It works even with background noise.
            </p>
            <Link
              to="/builder"
              className="inline-flex items-center gap-2 text-brand-400 font-semibold hover:text-brand-300 transition-colors"
            >
              Try it in the builder <ArrowRight size={16} />
            </Link>
          </div>
          <div className="space-y-3">
            {COMMANDS.map((cmd) => (
              <div
                key={cmd.phrase}
                className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/8"
              >
                <span className="font-mono text-sm text-brand-400 shrink-0 min-w-[160px]">
                  {cmd.phrase}
                </span>
                <span className="text-gray-400 text-sm">{cmd.action}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-32">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-brand-600 to-orange-600 p-12 text-center">
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
          <div className="relative">
            <ChefHat className="w-12 h-12 text-white/80 mx-auto mb-6" />
            <h2 className="text-4xl font-bold text-white mb-4">
              Ready to upgrade your recipe site?
            </h2>
            <p className="text-white/70 text-lg mb-8 max-w-lg mx-auto">
              Build your custom widget in under a minute. No account needed.
            </p>
            <Link
              to="/builder"
              className="inline-flex items-center gap-2 px-7 py-4 rounded-xl bg-white text-brand-600 font-bold text-lg hover:bg-brand-50 transition-colors shadow-xl"
            >
              Open Widget Builder <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/8 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-gray-500 text-sm">
            <ChefHat size={16} className="text-brand-500" />
            <span>SousChef Widget Builder</span>
          </div>
          <p className="text-gray-600 text-sm">Powered by Claude AI · MIT License</p>
        </div>
      </footer>
    </div>
  );
}
