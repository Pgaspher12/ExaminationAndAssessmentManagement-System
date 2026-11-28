/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import "@/global.css";

import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#162337",
    background: "#F4F7FB",
    backgroundElement: "#FFFFFF",
    backgroundSelected: "#DDF3EF",
    textSecondary: "#607086",
    primary: "#0F766E",
    primaryDark: "#115E59",
    coral: "#E76F51",
    gold: "#D99A2B",
    border: "#D6E0EA",
    danger: "#B54747",
  },
  dark: {
    text: "#F5F8FC",
    background: "#162337",
    backgroundElement: "#20334B",
    backgroundSelected: "#1D5C5B",
    textSecondary: "#B8C6D8",
    primary: "#55B8AA",
    primaryDark: "#8BD4C9",
    coral: "#F29A7F",
    gold: "#F1C46A",
    border: "#3B5068",
    danger: "#F08B8B",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
