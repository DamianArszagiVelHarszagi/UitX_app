// <Chip label="03/05/2026" /> wit vakje met paarse tekst. variant="purple" voor paars vakje met witte tekst.
// Voor datum, uur, plaats en prijs. Optioneel icon={<Ionicons .../>} voor het icoontje links.
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, sizes } from "@/styles/colors";

export default function Chip({ label, variant = "white", icon, style }) {
	const isPurple = variant === "purple";
	return (
		<View style={[styles.chip, isPurple && styles.purple, style]}>
			{icon}
			<Text style={[styles.label, isPurple && styles.whiteText]}>{label}</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	chip: {
		alignSelf: "flex-start",
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		backgroundColor: colors.white,
		borderRadius: sizes.radiusSmall,
		paddingHorizontal: 10,
		paddingVertical: 5,
	},
	purple: { backgroundColor: colors.purple },
	label: { fontFamily: fonts.title, fontSize: sizes.textSmall, color: colors.textOnWhite },
	whiteText: { color: colors.text },
});