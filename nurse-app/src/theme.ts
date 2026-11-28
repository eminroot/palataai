import { Platform } from "react-native";

/**
 * The ward console's language on a phone: the #edf3fd ground under white cards, #0f1f3d
 * ink, #1667e8 for anything that acts, the console's alert reds and ambers, and Plus
 * Jakarta Sans. Values are taken from the console's stylesheets.
 */
export const C = {
  blue: "#1667e8",
  blueDeep: "#0f55c9",
  sky: "#d6e7ff",
  sky2: "#eaf3ff",
  sky3: "#f4f8ff",
  pg: "#edf3fd",
  card: "#ffffff",
  ink: "#0f1f3d",
  ink75: "rgba(15,31,61,0.75)",
  ink60: "rgba(15,31,61,0.6)",
  ink50: "rgba(15,31,61,0.5)",
  ink25: "rgba(15,31,61,0.25)",
  ink12: "rgba(15,31,61,0.12)",
  ink07: "rgba(15,31,61,0.07)",
  red: "#e5484d",
  red2: "#d0493f",
  redText: "#b42318",
  redSoft: "#fdecea",
  amber: "#c27803",
  amberText: "#8a4b05",
  amberSoft: "#fff6e5",
  teal: "#2fb38e",
  tealText: "#17785c",
  tealSoft: "#e2f6ef",
  camera: "#0b1426",
};

export const GRAD = {
  blue: ["#3a93ff", "#1667e8", "#0d4cc8"],
  stop: ["#f0575c", "#d63b40", "#b42318"],
  warn: ["#f0a43a", "#d98612", "#b06a05"],
  done: ["#8796b0", "#63718c"],
} as const;

export const F = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semi: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  heavy: "PlusJakartaSans_800ExtraBold",
};

export const shadow = Platform.select({
  web: { boxShadow: "0 1px 2px rgba(15,31,61,0.04), 0 8px 24px rgba(15,31,61,0.06)" } as object,
  default: {
    shadowColor: "#0f1f3d",
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
});

/** Fills the parent; `StyleSheet.absoluteFillObject` is gone in React Native 0.88. */
export const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
