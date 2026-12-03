// <Heart saved={false} onPress={fn} /> rond groen hartje (opslaan). saved={true} geeft wit rondje met groen hartje.
// size is de breedte van het rondje (standaard 40).
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";
import { colors } from "@/styles/colors";

export default function Heart({ saved, onPress, size = 40, style }) {
	return (
		<Pressable
			onPress={onPress}
			style={[
				styles.heart,
				{ width: size, height: size, borderRadius: size / 2 },
				saved && styles.saved,
				style,
			]}
		>
			<Ionicons name="heart" size={size * 0.5} color={saved ? colors.green : colors.white} />
		</Pressable>
	);
}

const styles = StyleSheet.create({
	heart: { backgroundColor: colors.green, alignItems: "center", justifyContent: "center" },
	saved: { backgroundColor: colors.white },
});