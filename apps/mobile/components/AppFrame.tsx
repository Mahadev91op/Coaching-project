import React from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors } from "../theme/tokens";

/**
 * Responsive container that keeps mobile-app proportions crisp on phones,
 * tablets, and desktop web previews (never awkwardly stretched or left-aligned).
 */
export function AppFrame({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  if (Platform.OS !== "web") {
    return <View style={[styles.nativeRoot, style]}>{children}</View>;
  }
  return (
    <View style={styles.webBackdrop}>
      <View style={[styles.webShell, style]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  nativeRoot: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  webBackdrop: {
    flex: 1,
    backgroundColor: "#EEF2F6",
    alignItems: "center",
    justifyContent: "center",
  },
  webShell: {
    flex: 1,
    width: "100%",
    maxWidth: 460,
    backgroundColor: colors.canvas,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    shadowColor: "#101828",
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 4 },
  },
});
