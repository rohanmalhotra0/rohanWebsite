import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { centerOf } from './navigation';
import { ICON_BUTTON } from './styles';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  const Icon = dark ? Sun : Moon;
  const label = dark ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      data-theme-toggle=""
      className={ICON_BUTTON}
      onClick={(event) => toggleTheme(event.detail === 0 ? centerOf(event.currentTarget) : event)}
      aria-label={label}
      title={label}
    >
      <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
    </button>
  );
}
