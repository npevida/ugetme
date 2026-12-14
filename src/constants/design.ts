import { Platform, StyleSheet } from "react-native";
export const colors = {
  cream: "#F8F6F0",
  paper: "#EFEEE6",
  ink: "#292C24",
  muted: "#77796B",
  olive: "#626C48",
  sage: "#DEE3D2",
  line: "#DDDCD2",
  white: "#FFFFFF",
  error: "#9A4636",
};
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };
export const radii = { sm: 6, md: 14, pill: 100 };
export const typography = {
  display: Platform.select({
    ios: "Georgia",
    android: "serif",
    default: "Georgia",
  }),
  body: Platform.select({
    ios: "System",
    android: "sans-serif",
    default: "sans-serif",
  }),
};
export const shadows = {
  card: {
    shadowColor: colors.ink,
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
};
export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 22, gap: 22, paddingBottom: 40 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  title: {
    fontFamily: typography.display,
    fontSize: 36,
    lineHeight: 42,
    color: colors.ink,
  },
  heading: { fontFamily: typography.display, fontSize: 25, color: colors.ink },
  body: { fontSize: 15, lineHeight: 23, color: colors.ink },
  muted: { fontSize: 13, lineHeight: 20, color: colors.muted },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: "600",
    color: colors.olive,
  },
  panel: {
    padding: 20,
    backgroundColor: colors.paper,
    borderRadius: radii.md,
    gap: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    padding: 15,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.white,
  },
});
