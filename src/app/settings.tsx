import { Text, View } from "react-native";
import { Screen } from "@/components/common/ui";
import { ui } from "@/constants/design";
export default function SettingsScreen() {
  return (
    <Screen withHeader>
      <Text style={ui.title}>A few thoughtful details.</Text>
      {[
        [
          "Account",
          "Local demo profile. Sign-in and account management will arrive with Supabase integration.",
        ],
        [
          "Notifications",
          "Prototype placeholder. No notifications are scheduled or sent.",
        ],
        [
          "Privacy & storage",
          "Saved pieces, boards, and follows are stored on this device. Changing-room photos stay in session and are never uploaded.",
        ],
        [
          "Shopping",
          "The catalog, prices, availability, curators, and taste profile are sample data. Retailer buttons open brand homepages.",
        ],
        [
          "About You Get Me",
          "Phase 1 · A native fashion discovery experience. No payments, retailer feeds, AI requests, or virtual try-on are connected.",
        ],
      ].map(([title, body]) => (
        <View key={title} style={ui.panel}>
          <Text style={ui.heading}>{title}</Text>
          <Text style={ui.muted}>{body}</Text>
        </View>
      ))}
    </Screen>
  );
}
