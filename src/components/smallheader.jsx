import { Image } from "expo-image";
import { Link } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts } from "@/styles/colors";

export default function SmallHeader({
	title,
	titleSize,
	backButton = false,
	onBack,
	actionHref = "/profile",
	actionIcon = require("@/assets/icons/profile_grey.svg"),
	actionAccessibilityLabel = "Profiel",
}) {
	return (
		<SafeAreaView style={styles.header} edges={["top"]}>
			<View style={[styles.row, backButton && styles.rowWithBack]}>
				{backButton ? (
					<TouchableOpacity
						style={styles.backButton}
						onPress={onBack}
						hitSlop={8}
						accessibilityLabel="Terug"
					>
						<Image
							source={require("@/assets/icons/back_grey.svg")}
							style={styles.backIcon}
							contentFit="contain"
						/>
					</TouchableOpacity>
				) : null}
				<Text
					style={[
						styles.title,
						backButton && styles.titleWithBack,
						titleSize ? { fontSize: titleSize } : null,
					]}
				>
					{title}
				</Text>
				{backButton ? null : (
					<Link href={actionHref} asChild>
						<TouchableOpacity
							style={styles.actionButton}
							accessibilityLabel={actionAccessibilityLabel}
						>
							<Image
								source={actionIcon}
								style={styles.actionIcon}
								contentFit="contain"
							/>
						</TouchableOpacity>
					</Link>
				)}
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	header: {
		top: 0,
		left: 0,
		right: 0,
		zIndex: 10,
	},
	row: {
		height: 110,
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		paddingHorizontal: 16,
	},
	title: {
		fontFamily: fonts.logo,
		fontWeight: "bold",
		fontSize: 50,
		color: colors.green,
	},
	rowWithBack: {
		justifyContent: "flex-start",
	},
	titleWithBack: {
		marginLeft: 16,
	},
	backButton: {
		width: 38,
		height: 38,
		borderRadius: 19,
		backgroundColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	backIcon: {
		width: 11,
		height: 14,
	},
	actionButton: {
		width: 45,
		height: 45,
		borderRadius: 22.5,
		backgroundColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	actionIcon: {
		width: 20,
		height: 20,
	},
});