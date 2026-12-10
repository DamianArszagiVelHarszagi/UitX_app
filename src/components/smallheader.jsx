import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Link } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SmallHeader({
	title,
	titleSize,
	backButton = false,
	onBack,
	actionHref = "/profile",
	actionIcon = require("@/assets/icons/profile_white.svg"),
	actionAccessibilityLabel = "Profile",
}) {
	return (
		<SafeAreaView style={styles.header} edges={["top"]}>
			<View style={[styles.row, backButton && styles.rowWithBack]}>
				{backButton ? (
					<TouchableOpacity
						style={styles.backButton}
						onPress={onBack}
						accessibilityLabel="Terug"
					>
						<Ionicons name="chevron-back" size={24} color="#FFFFFF" />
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
		paddingHorizontal: 20,
	},
	title: {
		fontFamily: "ClashDisplay-Variable",
		fontWeight: "bold",
		fontSize: 50,
		color: "#1EFF00",
	},
	rowWithBack: {
		justifyContent: "flex-start",
	},
	titleWithBack: {
		marginLeft: 16,
	},
	backButton: {
		width: 42,
		height: 42,
		borderRadius: 21,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	actionButton: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	actionIcon: {
		width: 20,
		height: 20,
	},
});