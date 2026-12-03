import { Link, usePathname } from "expo-router";
import { View, StyleSheet, Pressable, Text } from "react-native";
import { Image } from "expo-image";
import { t } from "@/i18n";
import { colors, fonts, sizes } from "@/styles/colors";

export const navHeight = sizes.navHeight;

// Op deze schermen is er geen navbar.
const hiddenOn = ["/login", "/event", "/friends-list", "/add-friend", "/settings"];

const tabs = [
	{
		href: "/",
		label: "common.home",
		greenIcon: require("@/assets/icons/home_green.svg"),
		whiteIcon: require("@/assets/icons/home_white.svg"),
	},
	{
		href: "/browse",
		label: "common.browse",
		greenIcon: require("@/assets/icons/browse_green.svg"),
		whiteIcon: require("@/assets/icons/browse_white.svg"),
	},
	{
		href: "/map",
		label: "common.map",
		greenIcon: require("@/assets/icons/map_green.svg"),
		whiteIcon: require("@/assets/icons/map_white.svg"),
	},
	{
		href: "/friends",
		label: "common.friends",
		greenIcon: require("@/assets/icons/friends_green.svg"),
		whiteIcon: require("@/assets/icons/friends_white.svg"),
	},
];

export default function Navbar() {
	const pathname = usePathname();
	if (hiddenOn.some((path) => pathname.startsWith(path))) {
		return null;
	}

	return (
		<View style={styles.nav}>
			{tabs.map((tab) => {
				const isActive = pathname === tab.href;

				return (
					<Link key={tab.href} href={tab.href} asChild>
						<Pressable style={isActive ? styles.activeTab : styles.tab}>
							<Image
								source={isActive ? tab.greenIcon : tab.whiteIcon}
								style={styles.icon}
								contentFit="contain"
							/>
							{isActive && <Text style={styles.label}>{t(tab.label)}</Text>}
						</Pressable>
					</Link>
				);
			})}
		</View>
	);
}
const styles = StyleSheet.create({
	nav: {
		position: "absolute",
		bottom: 0,
		left: 0,
		right: 0,
		height: navHeight,
		flexDirection: "row",
		justifyContent: "center",
		alignItems: "center",
		gap: 16,
		paddingBottom: 12,
		backgroundColor: colors.background,
		borderTopLeftRadius: sizes.radiusLarge,
		borderTopRightRadius: sizes.radiusLarge,
	},
	tab: {
		width: 45,
		height: 45,
		borderRadius: 23,
		backgroundColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	activeTab: {
		height: 46,
		paddingHorizontal: 20,
		borderRadius: sizes.radiusPill,
		borderWidth: 1,
		borderColor: colors.green,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: 8,
	},
	icon: {
		width: 22,
		height: 22,
	},
	label: {
		color: colors.green,
		fontFamily: fonts.body,
		fontSize: sizes.textLarge,
	},
});