import { ThemeTokens } from '../constants/themes';
import { VisualEffectId } from '../types';

interface AmbientBackdropProps {
  theme: ThemeTokens;
  effect: VisualEffectId;
}

export function AmbientBackdrop({ theme, effect }: AmbientBackdropProps) {
  if (effect === 'minimal') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none"
    >
      {(effect === 'soft-aura' || effect === 'kinetic-horizon') && (
        <>
          <div
            className={`absolute -top-[14%] -left-[8%] h-[54vw] w-[54vw] max-h-[720px] max-w-[720px] rounded-full blur-3xl ${
              effect === 'kinetic-horizon' ? 'animate-ambient-slow' : ''
            }`}
            style={{
              background: `radial-gradient(circle, ${theme.auraPrimary} 0%, transparent 70%)`,
            }}
          />
          <div
            className={`absolute -right-[10%] -bottom-[16%] h-[52vw] w-[52vw] max-h-[700px] max-w-[700px] rounded-full blur-3xl ${
              effect === 'kinetic-horizon' ? 'animate-ambient-reverse' : ''
            }`}
            style={{
              background: `radial-gradient(circle, ${theme.auraSecondary} 0%, transparent 70%)`,
            }}
          />
        </>
      )}

      {effect === 'architectural-grid' && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right, ${theme.gridStroke} 1px, transparent 1px), linear-gradient(to bottom, ${theme.gridStroke} 1px, transparent 1px)`,
            backgroundSize: '56px 56px',
            maskImage:
              'radial-gradient(ellipse 80% 72% at 50% 48%, #000 35%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 80% 72% at 50% 48%, #000 35%, transparent 100%)',
          }}
        />
      )}

      {/* Subtle flanking geometric arcs for wide laptop screens */}
      <svg
        className="hidden lg:block absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 h-[540px] w-[540px] opacity-60"
        viewBox="0 0 400 400"
        fill="none"
      >
        <circle
          cx="200"
          cy="200"
          r="190"
          stroke={theme.gridStroke}
          strokeWidth="1"
        />
        <circle
          cx="200"
          cy="200"
          r="140"
          stroke={theme.gridStroke}
          strokeWidth="1"
          strokeDasharray="6 8"
        />
      </svg>

      <svg
        className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 h-[540px] w-[540px] opacity-60"
        viewBox="0 0 400 400"
        fill="none"
      >
        <circle
          cx="200"
          cy="200"
          r="190"
          stroke={theme.gridStroke}
          strokeWidth="1"
        />
        <circle
          cx="200"
          cy="200"
          r="140"
          stroke={theme.gridStroke}
          strokeWidth="1"
          strokeDasharray="6 8"
        />
      </svg>

      {effect === 'kinetic-horizon' && (
        <div
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px opacity-50"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${theme.gridStroke} 20%, ${theme.gridStroke} 80%, transparent 100%)`,
          }}
        />
      )}
    </div>
  );
}
