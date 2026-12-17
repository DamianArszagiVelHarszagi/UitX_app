import { Image } from "expo-image";
import { Link } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts, sizes } from "@/styles/colors";

export const headerHeight = 110;

export default function Header() {
	return (
		<SafeAreaView style={styles.header} edges={["top"]}>
			<View style={styles.row}>
				<Text style={styles.logo}>UiTX</Text>
				<Link href="/profile" asChild>
					<TouchableOpacity style={styles.profile} accessibilityLabel="Profiel">
						<Image
							source={require("@/assets/icons/profile_grey.svg")}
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
		backgroundColor: colors.background,
	},
	row: {
		height: headerHeight,
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		paddingHorizontal: sizes.padding,
	},
	// geen lineHeight: op android wordt het logo anders afgeknipt
	logo: {
		fontFamily: fonts.logo,
		fontWeight: "bold",
		fontSize: sizes.logo,
		color: colors.green,
		includeFontPadding: false,
	},
	profile: {
		width: 45,
		height: 45,
		borderRadius: 22.5,
		backgroundColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	profileIcon: {
		width: 16,
		height: 20,
	},
});