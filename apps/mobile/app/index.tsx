import { StyleSheet, Text, View } from "react-native";

export default function IndexScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>DevSamp Coaching Platform</Text>
      <Text style={styles.title}>Student Mobile Foundation</Text>
      <Text style={styles.body}>
        Expo Router scaffold is initialized. Product screens are not implemented yet.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "#ffffff",
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: "600",
    color: "#2563eb",
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 8,
  },
  body: {
    fontSize: 14,
    color: "#475569",
    lineHeight: 20,
  },
});
