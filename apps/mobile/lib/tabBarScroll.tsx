import React, { createContext, useCallback, useContext, useRef } from "react";
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";

interface TabBarScrollContextValue {
  translateY: Animated.Value;
  opacity: Animated.Value;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  showBar: () => void;
}

const TabBarScrollContext = createContext<TabBarScrollContextValue | null>(null);

/**
 * Shared scroll controller: hides the floating tab dock smoothly when scrolling down,
 * and brings it right back when scrolling up or near the top.
 */
export function TabBarScrollProvider({ children }: { children: React.ReactNode }) {
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const lastOffsetY = useRef(0);
  const isHidden = useRef(false);

  const animateBar = useCallback(
    (hide: boolean) => {
      if (isHidden.current === hide) return;
      isHidden.current = hide;
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: hide ? 110 : 0,
          useNativeDriver: true,
          speed: 20,
          bounciness: hide ? 0 : 5,
        }),
        Animated.timing(opacity, {
          toValue: hide ? 0 : 1,
          duration: hide ? 160 : 200,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [opacity, translateY],
  );

  const showBar = useCallback(() => animateBar(false), [animateBar]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const currentY = event.nativeEvent.contentOffset.y;
      const diff = currentY - lastOffsetY.current;
      lastOffsetY.current = currentY;

      if (currentY <= 24) {
        animateBar(false);
      } else if (diff > 8 && currentY > 60) {
        animateBar(true);
      } else if (diff < -6) {
        animateBar(false);
      }
    },
    [animateBar],
  );

  return (
    <TabBarScrollContext.Provider value={{ translateY, opacity, onScroll, showBar }}>
      {children}
    </TabBarScrollContext.Provider>
  );
}

export function useTabBarScroll() {
  return useContext(TabBarScrollContext);
}
