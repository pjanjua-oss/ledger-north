function ShieldIcon({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M20 2 L36 8 V19 C36 28 29 35 20 38 C11 35 4 28 4 19 V8 Z"
        fill="#15422b"
        stroke="#dfa931"
        strokeWidth="1.5"
      />
      <path d="M20 6 L32 10.5 V19 C32 26 26.5 31.5 20 34 C13.5 31.5 8 26 8 19 V10.5 Z" fill="#217d48" />
      <text x="20" y="24" textAnchor="middle" fontSize="13" fontWeight="700" fill="#f9edc9" fontFamily="Arial, sans-serif">
        PJ
      </text>
    </svg>
  );
}

interface LogoProps {
  size?: 'sm' | 'lg';
  showTagline?: boolean;
}

export function Logo({ size = 'lg', showTagline = false }: LogoProps) {
  const iconSize = size === 'lg' ? 48 : 32;
  return (
    <div className="flex items-center gap-3">
      <ShieldIcon size={iconSize} />
      <div>
        <div className={`font-bold leading-tight text-brand-900 ${size === 'lg' ? 'text-2xl' : 'text-lg'}`}>
          PJ <span className="text-gold-600">LEDGER</span>
        </div>
        <div className={`font-semibold uppercase tracking-wide text-brand-700 ${size === 'lg' ? 'text-xs' : 'text-[9px]'}`}>
          Business Suite Canada
        </div>
        {showTagline && (
          <div className="mt-0.5 text-[10px] font-medium text-gray-500">
            Powered by <span className="text-brand-700">PJ InsureTax</span>
          </div>
        )}
      </div>
    </div>
  );
}
