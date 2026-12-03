// <Button label="Toepassen" onPress={fn} /> groen gevuld. variant="secondary" groen omlijnd, "clear" rosé-rood omlijnd (alleen filters).
// Optioneel: icon={<Ionicons .../>} links van de tekst, style voor marges, flex={1} voor naast elkaar.
import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts, sizes } from "@/styles/colors";

export default function Button({ label, onPress, variant = "primary", icon, style }) {
	return (
		<Pressable onPress={onPress} style={[styles.button, styles[variant], style]}>
			{icon}
			<Text style={[styles.label, variant === "secondary" && styles.greenText, variant === "clear" && styles.roseText]}>{label}</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	button: {
		height: sizes.button,
		paddingHorizontal: sizes.padding,
		borderRadius: sizes.radius,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: sizes.gap,
	},
	primary: { backgroundColor: colors.green },
	secondary: { borderWidth: 1, borderColor: colors.green, backgroundColor: colors.background },
	clear: { borderWidth: 1, borderColor: colors.rosered },
	label: { fontFamily: fonts.title, fontSize: sizes.text, color: colors.textOnGreen },
	greenText: { color: colors.green },
	roseText: { color: colors.rosered },
});