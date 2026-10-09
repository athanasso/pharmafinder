/**
 * Compact Dark / Light mode toggle button.
 */

import React from 'react';
import { TouchableOpacity } from 'react-native';
import { Moon, Sun } from 'lucide-react-native';

import { useTheme } from '@/shared/theme/ThemeContext';

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <TouchableOpacity
      onPress={toggleTheme}
      className={`h-8 w-8 items-center justify-center rounded-xl ${
        isDark ? 'bg-slate-800' : 'bg-slate-100'
      }`}
      accessibilityRole="button"
      accessibilityLabel={
        isDark ? 'Switch to light mode' : 'Switch to dark mode'
      }
    >
      {isDark ? (
        <Sun size={16} color="#FBBF24" />
      ) : (
        <Moon size={16} color="#475569" />
      )}
    </TouchableOpacity>
  );
}
