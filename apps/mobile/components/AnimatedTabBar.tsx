import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTabBarScroll } from "../lib/tabBarScroll";
import { colors, radius, spacing } from "../theme/tokens";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const TABS: Array<{
  key: string;
  label: string;
  href: "/" | "/learning" | "/live" | "/tests" | "/profile";
  active: IconName;
  idle: IconName;
}> = [
  { key: "index", label: "Home", href: "/", active: "home", idle: "home-outline" },
  { key: "learning", label: "Learning", href: "/learning", active: "book", idle: "book-outline" },
  { key: "live", label: "Live", href: "/live", active: "radio", idle: "radio-outline" },
  { key: "tests", label: "Tests", href: "/tests", active: "clipboard", idle: "clipboard-outline" },
  { key: "profile", label: "Profile", href: "/profile", active: "person", idle: "person-outline" },
];

function TabItem({
  label,
  activeIcon,
  idleIcon,
  focused,
  onPress,
}: {
  label: string;
  activeIcon: IconName;
  idleIcon: IconName;
  focused: boolean;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const pillAnim = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const liftAnim = useRef(new Animated.Value(focused ? -1.5 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(pillAnim, {
        toValue: focused ? 1 : 0,
        useNativeDriver: true,
        speed: 24,
        bounciness: 6,
      }),
      Animated.spring(liftAnim, {
        toValue: focused ? -1.5 : 0,
        useNativeDriver: true,
        speed: 26,
        bounciness: 9,
      }),
    ]).start();
  }, [focused, liftAnim, pillAnim]);

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.88,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 12,
    }).start();
  };

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabTouch}
    >
      <Animated.View style={[styles.tabInner, { transform: [{ scale }] }]}>
        <View style={styles.pillWrap}>
          <Animated.View
            style={[
              styles.activePill,
              {
                opacity: pillAnim,
                transform: [
                  {
                    scaleX: pillAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.45, 1],
                    }),
                  },
                ],
              },
            ]}
          />
          <Animated.View style={{ transform: [{ translateY: liftAnim }] }}>
            <Ionicons
              name={focused ? activeIcon : idleIcon}
              size={20}
              color={focused ? colors.onPrimary : colors.muted}
            />
          </Animated.View>
        </View>
        <Text
          numberOfLines={1}
          style={[styles.label, focused ? styles.labelActive : styles.labelIdle]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

/**
 * Floating pill bottom navigation bar with:
 * - Hide on scroll down / reveal on scroll up
 * - Crisp electric blue active pill with spring animation
 * - Vector icons & subtle depth shadow
 */
export function AnimatedTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollCtx = useTabBarScroll();
  const bottomOffset = Math.max(insets.bottom, 12);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.outer,
        {
          bottom: bottomOffset,
          opacity: scrollCtx?.opacity ?? 1,
          transform: [{ translateY: scrollCtx?.translateY ?? 0 }],
        },
      ]}
    >
      <View style={styles.dock}>
        {TABS.map((tab) => {
          const focused =
            tab.href === "/"
              ? pathname === "/" || pathname === "/index"
              : pathname.startsWith(tab.href);

          return (
            <TabItem
              key={tab.key}
              label={tab.label}
              activeIcon={tab.active}
              idleIcon={tab.idle}
              focused={focused}
              onPress={() => {
                scrollCtx?.showBar();
                if (!focused) {
                  router.navigate(tab.href);
                }
              }}
            />
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 40,
  },
  dock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    shadowColor: colors.navy,
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  tabTouch: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tabInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  pillWrap: {
    width: 48,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  activePill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    shadowColor: colors.primary,
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  label: {
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
  labelActive: {
    color: colors.primary,
    fontWeight: "700",
  },
  labelIdle: {
    color: colors.muted,
    fontWeight: "500",
  },
});
