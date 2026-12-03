// <BottomPanel visible title="Categorie" onClose={fn} clearLabel="Wissen" onClear={fn} applyLabel="Toepassen" onApply={fn}>...inhoud...</BottomPanel>
// Paneel van onderaf met kruisje, titel en twee knoppen. De inhoud (checkboxen, slider) zet je als children.
import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Button from "@/components/ui/button";
import { colors, fonts, sizes } from "@/styles/colors";

export default function BottomPanel({ visible, title, onClose, clearLabel, onClear, applyLabel, onApply, children }) {
	return (
		<Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
			<Pressable style={styles.dim} onPress={onClose} />
			<View style={styles.panel}>
				<View style={styles.top}>
					<Text style={styles.title}>{title}</Text>
					<Pressable onPress={onClose} hitSlop={12}>
						<Ionicons name="close" size={28} color={colors.green} />
					</Pressable>
				</View>
				{children}
				<View style={styles.buttons}>
					<Button label={clearLabel} variant="clear" onPress={onClear} style={styles.button} />
					<Button label={applyLabel} onPress={onApply} style={styles.button} />
				</View>
			</View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	dim: { flex: 1, backgroundColor: colors.dim },
	panel: {
		backgroundColor: colors.background,
		borderTopLeftRadius: sizes.radius,
		borderTopRightRadius: sizes.radius,
		padding: 24,
		paddingBottom: 40,
		gap: sizes.padding,
	},
	top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
	title: { fontFamily: fonts.bodyBold, fontSize: sizes.title, color: colors.text },
	buttons: { flexDirection: "row", gap: sizes.gap, marginTop: sizes.padding },
	button: { flex: 1 },
});