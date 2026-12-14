import type { PropsWithChildren } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/common/ui";
import { colors, ui } from "@/constants/design";
export function BoardSheet({
  title,
  onClose,
  children,
  scroll = true,
}: PropsWithChildren<{ title: string; onClose(): void; scroll?: boolean }>) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          justifyContent: "flex-end",
          paddingTop: insets.top + 20,
        }}
      >
        <Pressable
          accessibilityLabel="Close sheet"
          onPress={onClose}
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(20,25,15,0.4)",
          }}
        />
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: "95%",
            backgroundColor: colors.cream,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingBottom: Math.max(insets.bottom, 16),
            flexShrink: 1,
          }}
        >
          <View
            style={{ ...ui.row, justifyContent: "space-between", padding: 18 }}
          >
            <Text style={[ui.heading, { flex: 1 }]}>{title}</Text>
            <Button title="Close" secondary onPress={onClose} />
          </View>
          {scroll ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingBottom: 20,
                gap: 16,
              }}
            >
              {children}
            </ScrollView>
          ) : (
            children
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
