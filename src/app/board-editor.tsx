import { useState } from "react";
import { KeyboardAvoidingView, Platform, Text, TextInput } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Screen, Button, EmptyState } from "@/components/common/ui";
import { useLibrary } from "@/store/library";
import { ui } from "@/constants/design";
export default function BoardEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { boards, createBoard, renameBoard } = useLibrary();
  const board = boards.find((b) => b.id === id);
  const [title, setTitle] = useState(board?.title ?? "");
  if (id && !board)
    return (
      <Screen withHeader>
        <EmptyState
          title="Board not found"
          message="Choose one of your own boards to edit."
        />
      </Screen>
    );
  return (
    <Screen withHeader>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ gap: 22 }}
      >
        <Text style={ui.title}>
          {id ? "A new name, same feeling." : "Every mood starts somewhere."}
        </Text>
        <Text style={ui.muted}>
          Give your collection a name. You can add pieces from any product page.
        </Text>
        <TextInput
          accessibilityLabel="Board name"
          placeholder="e.g. Sundays in the city"
          value={title}
          onChangeText={setTitle}
          maxLength={65}
          style={ui.input}
          autoFocus
        />
        <Button
          title={id ? "Save name" : "Create board"}
          disabled={!title.trim()}
          onPress={() => {
            if (id) {
              renameBoard(id, title);
              router.back();
            } else {
              const boardId = createBoard(title);
              router.replace({
                pathname: "/board/[id]",
                params: { id: boardId },
              });
            }
          }}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}
