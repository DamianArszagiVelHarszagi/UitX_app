// <SwitchRow label="Alleen gratis" value={waarde} onValueChange={setWaarde} /> rij met schakelaar rechts.
// Optioneel description="..." als kleine tekst onder het label.
import { StyleSheet, Switch, Text, View } from "react-native";
import { colors, fonts, sizes } from "@/styles/colors";

export default function SwitchRow({ label, description, value, onValueChange, style }) {
	return (
		<View style={[styles.row, style]}>
			<View style={styles.texts}>
				<Text style={styles.label}>{label}</Text>
				{description ? <Text style={styles.description}>{description}</Text> : null}
			</View>
			<Switch
				value={value}
				onValueChange={onValueChange}
				trackColor={{ false: colors.background, true: colors.green }}
				thumbColor={colors.white}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12 },
	texts: { flex: 1, paddingRight: sizes.padding },
	label: { fontFamily: fonts.body, fontSize: sizes.text, color: colors.text },
	description: { fontFamily: fonts.body, fontSize: sizes.textSmall, color: colors.text },
});