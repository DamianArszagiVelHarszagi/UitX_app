import { Image } from "expo-image";
import { Link } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts, sizes } from "@/styles/colors";

// hoogte zonder statusbalk, index.jsx zet de feed zelf al in een SafeAreaView (top)
export const headerHeight = 110;

export default function Header() {
	return (
		<SafeAreaView style={styles.header} edges={["top"]}>
			<View style={styles.row}>
				<Text style={styles.logo}>UiTX</Text>
				<Link href="/profile" asChild>
					<TouchableOpacity style={styles.profile} accessibilityLabel="Profiel">
						<Image
							source={require("@/assets/icons/profile_white.svg")}
							style={styles.profileIcon}
							contentFit="contain"
						/>
					</TouchableOpacity>
				</Link>
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	header: {
		position: "absolute",
		top: 0,
		left: 0,
		right: 0,
		// Blok in de kleur van Home (#40404A, zoals in Figma), zodat de kaarten niet zichtbaar achter de titel schuiven.
		backgroundColor: colors.background,
	},
	row: {
		height: headerHeight,
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		paddingHorizontal: sizes.padding,
	},
	logo: {
		fontFamily: fonts.title,
		fontSize: sizes.logo,
		color: colors.green,
	},
	profile: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	profileIcon: {
		width: 20,
		height: 20,
	},
});