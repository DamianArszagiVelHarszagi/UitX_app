// <AvatarStack uris={[foto1, foto2]} label="Ahmed and 2 others" /> overlappende avatars met tekst ernaast.
// De tekst komt van de aanroeper (via t()). Zonder label zijn er alleen avatars. size is de grootte van elke avatar.
import { StyleSheet, Text, View } from "react-native";
import Avatar from "@/components/ui/avatar";
import { colors, fonts, sizes } from "@/styles/colors";

export default function AvatarStack({ uris = [], label, size = 28, style }) {
	return (
		<View style={[styles.row, style]}>
			<View style={styles.row}>
				{uris.map((uri, index) => (
					<Avatar key={index} uri={uri} size={size} style={index > 0 && { marginLeft: -size / 3 }} />
				))}
			</View>
			{label ? <Text style={styles.label}>{label}</Text> : null}
		</View>
	);
}

const styles = StyleSheet.create({
	row: { flexDirection: "row", alignItems: "center", gap: sizes.gap },
	label: { fontFamily: fonts.title, fontSize: sizes.textSmall, color: colors.text },
});