// <Avatar uri={foto} size={56} /> ronde foto. selected={true} geeft een groene rand. name={"Ahmed"} toont een naam eronder.
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, sizes } from "@/styles/colors";

export default function Avatar({ uri, size = 56, selected, name, style }) {
	return (
		<View style={[styles.box, style]}>
			<Image
				source={uri ? { uri } : null}
				style={[
					styles.image,
					{ width: size, height: size, borderRadius: size / 2 },
					selected && styles.selected,
				]}
				contentFit="cover"
			/>
			{name ? <Text style={[styles.name, selected && styles.selectedName]}>{name}</Text> : null}
		</View>
	);
}

const styles = StyleSheet.create({
	box: { alignItems: "center", gap: 4 },
	image: { backgroundColor: colors.purple, borderWidth: 1, borderColor: colors.white },
	selected: { borderWidth: 2, borderColor: colors.green },
	name: { fontFamily: fonts.bodyBold, fontSize: sizes.textSmall, color: colors.text },
	selectedName: { color: colors.green },
});