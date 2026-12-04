import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ImageBackground,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../services/api";
import { Colors } from "../theme/colors";

const WELCOME =
  "Hey! I'm your Fitsync Wellness Companion. Ask me about today's workout, your nutrition targets, previous meals, recovery, or anything related to your wellness. What's on your mind?";

export default function WellnessChatScreen({ navigation }) {
  const [messages, setMessages] = useState([
    { role: "assistant", text: WELCOME },
  ]);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  const send = async () => {
    const message = input.trim();

    if (!message || sending) return;

    const previous = messages;

    setInput("");
    setMessages((old) => [...old, { role: "user", text: message }]);

    setSending(true);

    try {
      const history = previous
        .slice(-10)
        .map(({ role, text }) => ({ role, text }));

      const result = await api.sendWellnessMessage(message, history);

      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          text: result.reply || "I'm here to support your wellness.",
        },
      ]);
    } catch (error) {
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          text:
            error.message || "I couldn't connect right now. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <ImageBackground
      source={require("../components/fitsync-background.png")}
      resizeMode="stretch"
      style={styles.background}
    >
      <SafeAreaView
        style={[styles.container, { backgroundColor: Colors.card }]}
        edges={["top", "bottom", "left", "right"]}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            accessibilityLabel="Go back"
            style={styles.back}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Wellness Companion</Text>

            <Text style={styles.subtitle}>
              Wellness support, not medical care
            </Text>
          </View>
        </View>

        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={0}
        >
          <FlatList
            ref={listRef}
            style={styles.list}
            data={messages}
            keyExtractor={(_, index) => String(index)}
            contentContainerStyle={styles.messages}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            onLayout={() =>
              listRef.current?.scrollToEnd({
                animated: false,
              })
            }
            onContentSizeChange={() =>
              listRef.current?.scrollToEnd({
                animated: true,
              })
            }
            renderItem={({ item }) => (
              <View
                style={[
                  styles.bubble,
                  item.role === "user" ? styles.userBubble : styles.botBubble,
                ]}
              >
                <Text
                  style={[
                    styles.bubbleText,
                    item.role === "user" && styles.userText,
                  ]}
                >
                  {item.text}
                </Text>
              </View>
            )}
            ListFooterComponent={
              sending ? (
                <View
                  style={[styles.bubble, styles.botBubble, styles.thinking]}
                >
                  <ActivityIndicator size="small" color={Colors.primary} />

                  <Text style={styles.bubbleText}>Thinking...</Text>
                </View>
              ) : null
            }
          />

          <View style={styles.composer}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask me about your wellness..."
              placeholderTextColor={Colors.textLight}
              multiline
              maxLength={1000}
              style={styles.input}
              editable={!sending}
            />

            <TouchableOpacity
              onPress={send}
              disabled={!input.trim() || sending}
              style={[
                styles.send,
                (!input.trim() || sending) && {
                  opacity: 0.5,
                },
              ]}
            >
              <Text style={styles.sendText}>Send</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  container: {
    flex: 1,
    paddingTop: 8,
    backgroundColor: "transparent",
  },

  keyboardContainer: {
    flex: 1,
  },

  list: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 15,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },

  back: {
    marginRight: 16,
    paddingHorizontal: 4,
  },

  backText: {
    color: Colors.primary,
    fontSize: 32,
  },

  title: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.textPrimary,
  },

  subtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  messages: {
    padding: 16,
    paddingBottom: 24,
    gap: 12,
  },

  bubble: {
    maxWidth: "85%",
    padding: 14,
    borderRadius: 18,
  },

  botBubble: {
    alignSelf: "flex-start",
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: Colors.primary,
  },

  bubbleText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textPrimary,
  },

  userText: {
    color: "#FFFFFF",
  },

  thinking: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 12,
    gap: 10,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },

  input: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    minHeight: 44,
    maxHeight: 110,
    color: Colors.textPrimary,
  },

  send: {
    backgroundColor: Colors.secondary,
    borderRadius: 16,
    paddingHorizontal: 17,
    paddingVertical: 12,
  },

  sendText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
