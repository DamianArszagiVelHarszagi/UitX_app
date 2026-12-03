// <EmptyState title="Geen activiteiten gevonden" text="Probeer een andere categorie..." actionLabel="Wis alle filters" onAction={fn} />
// Lege staat: titel, tekst en een groene onderlijnde link (actionLabel en onAction zijn optioneel).
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, sizes } from "@/styles/colors";

export default function EmptyState({ title, text, actionLabel, onAction }) {
	return (
		<View style={styles.box}>
			<Text style={styles.title}>{title}</Text>
			{text ? <Text style={styles.text}>{text}</Text> : null}
			{actionLabel ? (
				<Pressable onPress={onAction}>
					<Text style={styles.action}>{actionLabel}</Text>
				</Pressable>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	box: { padding: sizes.padding, gap: sizes.gap },
	title: { fontFamily: fonts.title, fontSize: sizes.titleSmall, color: colors.text },
	text: { fontFamily: fonts.body, fontSize: sizes.text, color: colors.text },
	action: { fontFamily: fonts.bodyBold, fontSize: sizes.textSmall, color: colors.green, textDecorationLine: "underline" },
});