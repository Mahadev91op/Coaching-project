import React from "react";
import { Tabs } from "expo-router";
import { AnimatedTabBar } from "../../components/AnimatedTabBar";
import { TabBarScrollProvider } from "../../lib/tabBarScroll";

export default function TabsLayout() {
  return (
    <TabBarScrollProvider>
      <Tabs
        tabBar={() => <AnimatedTabBar />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: "transparent" },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="learning" options={{ title: "Learning" }} />
        <Tabs.Screen name="live" options={{ title: "Live" }} />
        <Tabs.Screen name="tests" options={{ title: "Tests" }} />
        <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      </Tabs>
    </TabBarScrollProvider>
  );
}
