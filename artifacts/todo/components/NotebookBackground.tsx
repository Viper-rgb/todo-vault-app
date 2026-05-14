import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import Svg, { Line } from "react-native-svg";

interface Props {
  children: React.ReactNode;
  height?: number;
}

export function NotebookBackground({ children, height = 2000 }: Props) {
  const lineCount = Math.ceil(height / 44);
  const lines = Array.from({ length: lineCount });

  if (Platform.OS === "web") {
    return (
      <View style={styles.container}>
        <View style={[styles.linesWeb, { height }]}>{children}</View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Svg
        width="100%"
        height={height}
        style={StyleSheet.absoluteFill}
        preserveAspectRatio="none"
      >
        {lines.map((_, i) => (
          <Line
            key={i}
            x1="0"
            y1={44 + i * 44}
            x2="100%"
            y2={44 + i * 44}
            stroke="#1e1e1e"
            strokeWidth="1"
          />
        ))}
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  linesWeb: {
    backgroundImage:
      "repeating-linear-gradient(transparent, transparent 43px, #1e1e1e 43px, #1e1e1e 44px)",
  },
});
