// <Tag label="Expo" /> paars vakje met witte tekst (categorie).
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, sizes } from "@/styles/colors";

export default function Tag({ label, style }) {
	return (
		<View style={[styles.tag, style]}>
			<Text style={styles.label}>{label}</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	tag: {
		alignSelf: "flex-start",
		backgroundColor: colors.purple,
		borderRadius: sizes.radiusSmall,
		paddingHorizontal: 10,
		paddingVertical: 4,
	},
	label: { fontFamily: fonts.title, fontSize: sizes.textSmall, color: colors.text },
});