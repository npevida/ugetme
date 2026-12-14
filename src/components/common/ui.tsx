import { PropsWithChildren } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  StyleProp,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Feather from "@expo/vector-icons/Feather";
import { colors, ui } from "@/constants/design";
import { useLibrary } from "@/store/library";
export function Screen({
  children,
  scroll = true,
  withHeader = false,
}: PropsWithChildren<{ scroll?: boolean; withHeader?: boolean }>) {
  const { ready, error } = useLibrary();
  return (
    <SafeAreaView
      style={ui.page}
      edges={
        withHeader ? ["bottom", "left", "right"] : ["top", "left", "right"]
      }
    >
      {error && (
        <Text
          accessibilityRole="alert"
          style={{ ...ui.muted, padding: 12, color: colors.error }}
        >
          {error}
        </Text>
      )}
      {!ready ? (
        <View style={{ flex: 1, justifyContent: "center" }}>
          <ActivityIndicator
            color={colors.olive}
            accessibilityLabel="Loading your style space"
          />
        </View>
      ) : scroll ? (
        <ScrollView
          contentContainerStyle={ui.content}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </SafeAreaView>
  );
}
export function Button({
  title,
  onPress,
  secondary = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingHorizontal: 20,
        paddingVertical: 15,
        minHeight: 48,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: secondary ? colors.line : colors.olive,
        backgroundColor: secondary ? "transparent" : colors.olive,
        opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
        alignItems: "center",
      })}
    >
      <Text
        style={{
          color: secondary ? colors.ink : colors.white,
          fontSize: 14,
          fontWeight: "500",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
export function IconButton({
  name,
  label,
  onPress,
  active = false,
}: {
  name: React.ComponentProps<typeof Feather>["name"];
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        minWidth: 44,
        minHeight: 44,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: active ? colors.sage : colors.cream,
        borderRadius: 24,
      }}
    >
      <Feather name={name} size={20} color={colors.olive} />
    </Pressable>
  );
}
export function SectionHeader({
  title,
  subtitle,
  action,
  onPress,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ ...ui.row, justifyContent: "space-between" }}>
        <Text style={[ui.heading, { flex: 1 }]}>{title}</Text>
        {action && onPress && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action}
            onPress={onPress}
            style={{ paddingVertical: 12 }}
          >
            <Text style={ui.muted}>{action} ↗</Text>
          </Pressable>
        )}
      </View>
      {subtitle && <Text style={ui.muted}>{subtitle}</Text>}
    </View>
  );
}
export function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={{
        paddingHorizontal: 16,
        minHeight: 44,
        justifyContent: "center",
        borderRadius: 24,
        backgroundColor: selected ? colors.olive : colors.paper,
        borderWidth: 1,
        borderColor: selected ? colors.olive : colors.line,
      }}
    >
      <Text
        style={{ color: selected ? colors.white : colors.ink, fontSize: 13 }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <View style={{ ...ui.panel, paddingVertical: 35 }}>
      <Text style={ui.heading}>{title}</Text>
      <Text style={ui.muted}>{message}</Text>
    </View>
  );
}
export function SearchBar({
  value,
  onChangeText,
  onSubmit,
  placeholder = "Describe what you’re looking for…",
  style,
}: {
  value: string;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[ui.row, style]}>
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        style={[ui.input, { flex: 1 }]}
      />
      <IconButton name="arrow-up" label="Send search" onPress={onSubmit} />
    </View>
  );
}
