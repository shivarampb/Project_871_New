/**
 * IntroPanel — Aerospace-themed landing with rich SVG illustrations.
 */
import { ArrowRight, Shield, Zap, Code2, Cpu } from 'lucide-react'

interface Props { onGetStarted: () => void }

function AircraftHeroSVG() {
  return (
    <svg viewBox="0 0 700 220" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <linearGradient id="ah-fuse" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#1e3a5f"/>
          <stop offset="40%" stopColor="#2563eb" stopOpacity="0.95"/>
          <stop offset="100%" stopColor="#1e3a5f"/>
        </linearGradient>
        <linearGradient id="ah-wing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1d4ed8"/>
          <stop offset="100%" stopColor="#1e3a8a"/>
        </linearGradient>
        <radialGradient id="ah-grd" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0f1e3a"/>
          <stop offset="100%" stopColor="#050b14"/>
        </radialGradient>
        <filter id="ah-glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="ah-soft"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>

      {/* Background glow */}
      <ellipse cx="350" cy="110" rx="300" ry="80" fill="#1d4ed8" opacity="0.04"/>

      {/* Grid lines (radar-like) */}
      {[60,110,160].map(y => <line key={y} x1="0" y1={y} x2="700" y2={y} stroke="#1a2744" strokeWidth="0.6" opacity="0.5"/>)}
      {[100,200,300,400,500,600].map(x => <line key={x} x1={x} y1="0" x2={x} y2="220" stroke="#1a2744" strokeWidth="0.5" opacity="0.4"/>)}

      {/* Wing upper */}
      <path d="M270,106 L80,36 L105,100 L255,108 Z" fill="url(#ah-wing)" stroke="#3b82f6" strokeWidth="1" opacity="0.94"/>
      {/* Wing lower */}
      <path d="M270,114 L80,184 L105,120 L255,112 Z" fill="url(#ah-wing)" stroke="#3b82f6" strokeWidth="1" opacity="0.94"/>

      {/* Engine pods */}
      <ellipse cx="144" cy="68" rx="40" ry="11" fill="#0f1f3d" stroke="#2563eb" strokeWidth="1.5"/>
      <ellipse cx="184" cy="68" rx="10" ry="7" fill="#1d4ed8" opacity="0.5"/>
      <ellipse cx="104" cy="68" rx="10" ry="5" fill="#f97316" opacity="0.65" filter="url(#ah-soft)"/>
      <ellipse cx="144" cy="152" rx="40" ry="11" fill="#0f1f3d" stroke="#2563eb" strokeWidth="1.5"/>
      <ellipse cx="184" cy="152" rx="10" ry="7" fill="#1d4ed8" opacity="0.5"/>
      <ellipse cx="104" cy="152" rx="10" ry="5" fill="#f97316" opacity="0.65" filter="url(#ah-soft)"/>

      {/* Fuselage */}
      <path d="M105,110 C124,98 175,96 270,96 L510,96 C578,96 626,101 650,110 C626,119 578,124 510,124 L270,124 C175,124 124,122 105,110 Z"
        fill="url(#ah-fuse)" stroke="#60a5fa" strokeWidth="1.5" filter="url(#ah-glow)"/>

      {/* H-stab */}
      <path d="M122,110 L62,91 L80,107 L120,110 Z" fill="#1d4ed8" stroke="#3b82f6" strokeWidth="0.8" opacity="0.9"/>
      <path d="M122,110 L62,129 L80,113 L120,110 Z" fill="#1d4ed8" stroke="#3b82f6" strokeWidth="0.8" opacity="0.9"/>
      {/* Vertical fin */}
      <path d="M114,110 L96,82 L110,110 Z" fill="#1d4ed8" stroke="#3b82f6" strokeWidth="0.7" opacity="0.7"/>

      {/* Cockpit */}
      <path d="M650,110 Q672,101 688,110 Q672,119 650,110 Z" fill="#93c5fd" opacity="0.5"/>

      {/* Accent lines on fuselage */}
      <line x1="280" y1="103" x2="560" y2="103" stroke="#60a5fa" strokeWidth="0.7" opacity="0.4"/>
      <line x1="280" y1="117" x2="560" y2="117" stroke="#60a5fa" strokeWidth="0.7" opacity="0.4"/>

      {/* Nav lights */}
      <circle cx="80" cy="36"  r="4.5" fill="#ef4444" opacity="0.95" filter="url(#ah-soft)"/>
      <circle cx="80" cy="184" r="4.5" fill="#22c55e" opacity="0.95" filter="url(#ah-soft)"/>
      <circle cx="688" cy="110" r="3.5" fill="#fff" opacity="0.7" filter="url(#ah-soft)"/>

      {/* Document tags floating near aircraft */}
      {[['PSAC',310,76],['SDP',390,76],['SVP',470,76],['SQAP',550,76]].map(([lbl,x,y]) => (
        <g key={lbl}>
          <rect x={Number(x)-18} y={Number(y)-10} width="36" height="16" rx="4"
            fill="#0f1e3a" stroke="#3b82f666" strokeWidth="1"/>
          <text x={x} y={Number(y)+4} textAnchor="middle" fill="#60a5fa" fontSize="7.5" fontFamily="monospace" fontWeight="bold">{lbl}</text>
          <line x1={x} y1={Number(y)+6} x2={x} y2={96} stroke="#3b82f633" strokeWidth="0.8" strokeDasharray="3 2"/>
        </g>
      ))}
      {[['SECI',330,148],['SCI',420,148],['IVVR',510,148]].map(([lbl,x,y]) => (
        <g key={lbl}>
          <rect x={Number(x)-18} y={Number(y)-10} width="36" height="16" rx="4"
            fill="#0f1e3a" stroke="#3b82f666" strokeWidth="1"/>
          <text x={x} y={Number(y)+4} textAnchor="middle" fill="#60a5fa" fontSize="7.5" fontFamily="monospace" fontWeight="bold">{lbl}</text>
          <line x1={x} y1={Number(y)-6} x2={x} y2={124} stroke="#3b82f633" strokeWidth="0.8" strokeDasharray="3 2"/>
        </g>
      ))}
    </svg>
  )
}

function FeatureBannerSVG() {
  return (
    <svg viewBox="0 0 680 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <filter id="fb-glow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      {/* DO-178C section */}
      <rect x="8" y="8" width="316" height="64" rx="8" fill="#0a1525" stroke="#1e3a5f" strokeWidth="1.2"/>
      <rect x="16" y="16" width="130" height="48" rx="5" fill="#0f1e3a" stroke="#3b82f688" strokeWidth="1"/>
      <text x="81" y="36" textAnchor="middle" fill="#3b82f6" fontSize="10" fontFamily="monospace" fontWeight="bold">DO-178C</text>
      <text x="81" y="50" textAnchor="middle" fill="#60a5fa88" fontSize="7.5" fontFamily="monospace">Software</text>
      {['PSAC','SDP','SVP','SCMP','SQAP','SRS','SDS','SCS'].map((d,i) => (
        <g key={d}>
          <rect x={154+(i%4)*38} y={i<4?20:46} width="34" height="14" rx="3" fill="#1e3a5f" stroke="#3b82f644" strokeWidth="0.8"/>
          <text x={171+(i%4)*38} y={i<4?31:57} textAnchor="middle" fill="#60a5fa" fontSize="6.5" fontFamily="monospace" fontWeight="bold">{d}</text>
        </g>
      ))}

      {/* Arrow */}
      <text x="340" y="44" textAnchor="middle" fill="#334155" fontSize="18" fontFamily="monospace">→</text>

      {/* DO-254 section */}
      <rect x="356" y="8" width="316" height="64" rx="8" fill="#050e0a" stroke="#14372d" strokeWidth="1.2"/>
      <rect x="364" y="16" width="130" height="48" rx="5" fill="#0d2318" stroke="#10b98188" strokeWidth="1"/>
      <text x="429" y="36" textAnchor="middle" fill="#10b981" fontSize="10" fontFamily="monospace" fontWeight="bold">DO-254</text>
      <text x="429" y="50" textAnchor="middle" fill="#10b98188" fontSize="7.5" fontFamily="monospace">Hardware</text>
      {['PHAC','HDP','HVVP','HCMP','HRS','HDS','HAS','HCI'].map((d,i) => (
        <g key={d}>
          <rect x={502+(i%4)*38} y={i<4?20:46} width="34" height="14" rx="3" fill="#14372d" stroke="#10b98144" strokeWidth="0.8"/>
          <text x={519+(i%4)*38} y={i<4?31:57} textAnchor="middle" fill="#10b981" fontSize="6.5" fontFamily="monospace" fontWeight="bold">{d}</text>
        </g>
      ))}
    </svg>
  )
}

export function IntroPanel({ onGetStarted }: Props) {
  return (
    <div className="min-h-screen flex flex-col"
      style={{ background: 'radial-gradient(ellipse at 50% 15%, #0f1e3a 0%, #060c18 55%, #030709 100%)' }}>

      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-3 border-b"
        style={{ borderColor: '#1a2744', backgroundColor: '#0b1120cc', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shadow-lg"
            style={{ background: 'linear-gradient(135deg, #1F3964 0%, #2563eb 100%)' }}>
            <span className="text-white text-xs font-black">DP</span>
          </div>
          <div>
            <div className="text-sm font-bold text-white leading-tight">Document Generator</div>
            <div className="text-xs text-gray-500 leading-tight">Data Patterns (India) Limited</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"/>
          <span className="text-xs text-gray-500 hidden sm:block">System ready</span>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-10 gap-8">

        {/* Aircraft hero illustration */}
        <div className="w-full max-w-3xl rounded-2xl overflow-hidden border"
          style={{ borderColor: '#1a2744', backgroundColor: '#060d1a' }}>
          <AircraftHeroSVG />
        </div>

        {/* Title */}
        <div className="text-center max-w-xl">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="h-px flex-1 max-w-16" style={{ background: 'linear-gradient(to right, transparent, #3b82f6)' }}/>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border"
              style={{ borderColor: '#1e3a5f', backgroundColor: '#0f1e3a' }}>
              <Zap size={11} className="text-blue-400"/>
              <span className="text-xs font-mono font-bold tracking-widest text-blue-400 uppercase">Avionics Certification Pipeline</span>
            </div>
            <div className="h-px flex-1 max-w-16" style={{ background: 'linear-gradient(to left, transparent, #3b82f6)' }}/>
          </div>

          <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight mb-3">
            DO-178C <span className="text-blue-400">/</span> DO-254
            <br />
            <span style={{ background: 'linear-gradient(90deg, #60a5fa, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Document Generator
            </span>
          </h1>
          <p className="text-sm text-gray-400 leading-relaxed">
            AI-powered aerospace certification document generation.<br/>
            Section-by-section, guided, compliant with RTCA standards.
          </p>
        </div>

        {/* Feature banner illustration */}
        <div className="w-full max-w-3xl rounded-xl overflow-hidden border"
          style={{ borderColor: '#1a2744', backgroundColor: '#060d1a' }}>
          <FeatureBannerSVG />
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-8 sm:gap-12 py-3 px-8 rounded-2xl border"
          style={{ borderColor: '#1a2744', backgroundColor: '#0b112088' }}>
          {[['23','Documents'],['2','Standards'],['5','DAL Levels']].map(([val,label]) => (
            <div key={label} className="flex flex-col items-center gap-0.5">
              <span className="text-2xl font-black text-white tabular-nums">{val}</span>
              <span className="text-xs text-gray-500 uppercase tracking-widest">{label}</span>
            </div>
          ))}
          <div className="hidden sm:block w-px h-8" style={{ backgroundColor: '#1a2744' }}/>
          <div className="hidden sm:flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs"
              style={{ borderColor: '#1e3a5f', backgroundColor: '#0f1e3a' }}>
              <Code2 size={12} className="text-blue-400"/> <span className="font-mono font-bold text-blue-400">Software</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs"
              style={{ borderColor: '#14372d', backgroundColor: '#0d2318' }}>
              <Cpu size={12} className="text-emerald-400"/> <span className="font-mono font-bold text-emerald-400">Hardware</span>
            </div>
          </div>
        </div>

        {/* CTA */}
        <button onClick={onGetStarted}
          className="group flex items-center gap-3 px-10 py-4 rounded-2xl font-bold text-white text-base transition-all duration-300 hover:scale-105 active:scale-95"
          style={{ background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', boxShadow: '0 8px 40px #2563eb55, 0 2px 8px #00000066' }}>
          <Shield size={18} className="opacity-80"/>
          Start Document Intake
          <ArrowRight size={18} className="transition-transform group-hover:translate-x-1"/>
        </button>

        <p className="text-xs text-gray-600 text-center max-w-md leading-relaxed">
          Documents generated in compliance with <span className="text-gray-500">RTCA/DO-178C</span> and{' '}
          <span className="text-gray-500">RTCA/DO-254</span>. Always review with your DER before submission.
        </p>
      </main>

      <footer className="px-6 py-3 border-t flex items-center justify-between"
        style={{ borderColor: '#1a2744', backgroundColor: '#0b1120' }}>
        <span className="text-xs text-gray-600">© {new Date().getFullYear()} Data Patterns (India) Limited — Avionics Division</span>
        <span className="text-xs text-gray-700 font-mono">DO-178C / DO-254 Ready</span>
      </footer>
    </div>
  )
}
