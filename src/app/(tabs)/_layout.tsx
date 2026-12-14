import { Tabs } from "expo-router";
import Feather from "@expo/vector-icons/Feather";
import { colors } from "@/constants/design";
const icons = {
  index: "compass",
  search: "search",
  boards: "grid",
  saved: "heart",
  profile: "user",
} as const;
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.olive,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.cream,
          borderTopColor: colors.line,
        },
        tabBarLabelStyle: { fontSize: 10 },
        tabBarIcon: ({ color, size }) => (
          <Feather
            name="compass"
            size={size}
            color={typeof color === "string" ? color : colors.olive}
          />
        ),
      }}
    >
      {Object.entries(icons).map(([name, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title:
              name === "index"
                ? "Discover"
                : name[0].toUpperCase() + name.slice(1),
            tabBarIcon: ({ color, size }) => (
              <Feather
                name={icon}
                size={size}
                color={typeof color === "string" ? color : colors.olive}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
