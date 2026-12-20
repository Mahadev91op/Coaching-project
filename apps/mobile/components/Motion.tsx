import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { colors, motion, radius } from "../theme/tokens";

/**
 * Spring-scale pressable for crisp 60fps tactile micro-interactions.
 * IMPORTANT: passes `containerStyle` (e.g. `{ flex: 1 }`) to the outer Pressable
 * so flex children fill their full row width cleanly on both mobile and web.
 */
interface AnimatedPressableProps extends PressableProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
}

export function AnimatedPressable({
  children,
  style,
  containerStyle,
  scaleTo = 0.97,
  onPressIn,
  onPressOut,
  ...rest
}: AnimatedPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const flat = StyleSheet.flatten(style) ?? {};
  const outerLayout: ViewStyle = {
    ...(flat.flex !== undefined ? { flex: flat.flex } : {}),
    ...(flat.flexGrow !== undefined ? { flexGrow: flat.flexGrow } : {}),
    ...(flat.flexBasis !== undefined ? { flexBasis: flat.flexBasis } : {}),
    ...(flat.width !== undefined ? { width: flat.width } : {}),
    ...(flat.alignSelf !== undefined ? { alignSelf: flat.alignSelf } : {}),
  };

  const handleIn = (e: Parameters<NonNullable<PressableProps["onPressIn"]>>[0]) => {
    Animated.spring(scale, {
      toValue: scaleTo,
      useNativeDriver: true,
      speed: 45,
      bounciness: 6,
    }).start();
    onPressIn?.(e);
  };

  const handleOut = (e: Parameters<NonNullable<PressableProps["onPressOut"]>>[0]) => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 8,
    }).start();
    onPressOut?.(e);
  };

  return (
    <Pressable
      onPressIn={handleIn}
      onPressOut={handleOut}
      style={[outerLayout, containerStyle]}
      {...rest}
    >
      <Animated.View
        style={[
          style,
          flat.marginHorizontal === undefined &&
          flat.marginLeft === undefined &&
          flat.marginRight === undefined
            ? styles.innerFill
            : undefined,
          { transform: [{ scale }] },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Staggered fade + slide-up entrance animation matching Stitch easing.
 */
interface FadeSlideInProps {
  children: React.ReactNode;
  delay?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
}

export function FadeSlideIn({ children, delay = 0, distance = 12, style }: FadeSlideInProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(distance)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: motion.surfaceEnter,
        delay,
        easing: Easing.bezier(0.2, 0, 0, 1),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: motion.surfaceEnter + 60,
        delay,
        easing: Easing.bezier(0.2, 0, 0, 1),
        useNativeDriver: true,
      }),
    ]).start();
  }, [delay, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * Smoothly animated progress bar.
 */
export function AnimatedProgressBar({
  percent,
  color = colors.primary,
  height = 8,
}: {
  percent: number;
  color?: string;
  height?: number;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: clamped,
      duration: 500,
      easing: Easing.bezier(0.2, 0, 0, 1),
      useNativeDriver: false,
    }).start();
  }, [clamped, widthAnim]);

  const widthInterpolated = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={[styles.track, { height }]}>
      <Animated.View style={[styles.fill, { width: widthInterpolated, backgroundColor: color }]} />
    </View>
  );
}

/**
 * Live-class pulsing status dot.
 */
export function PulseDot({ color = colors.error, size = 8 }: { color?: string; size?: number }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.35,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        borderRadius: radius.full,
        backgroundColor: color,
        opacity: pulse,
      }}
    />
  );
}

/**
 * Clean shimmering skeleton card for smooth DB loading states.
 */
export function SkeletonCard({ height = 96 }: { height?: number }) {
  const shimmer = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 0.9, duration: 650, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0.45, duration: 650, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer]);

  return <Animated.View style={[styles.skeleton, { height, opacity: shimmer }]} />;
}

const styles = StyleSheet.create({
  innerFill: {
    width: "100%",
  },
  track: {
    width: "100%",
    backgroundColor: colors.border,
    borderRadius: radius.full,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: radius.full,
  },
  skeleton: {
    width: "100%",
    backgroundColor: colors.border,
    borderRadius: radius.lg,
  },
});
