import { Link, usePathname } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, sizes } from "@/styles/colors";

export const navHeight = sizes.navHeight;

const tabs = [
	{
		href: "/",
		label: "Home",
		greenIcon: require("@/assets/icons/home_green.svg"),
		greyIcon: require("@/assets/icons/home_grey.svg"),
	},
	{
		href: "/browse",
		label: "Ontdekken",
		greenIcon: require("@/assets/icons/browse_green.svg"),
		greyIcon: require("@/assets/icons/browse_grey.svg"),
	},
	{
		href: "/map",
		label: "Kaart",
		greenIcon: require("@/assets/icons/map_green.svg"),
		greyIcon: require("@/assets/icons/map_grey.svg"),
	},
	{
		href: "/friends",
		label: "Vrienden",
		greenIcon: require("@/assets/icons/friends_green.svg"),
		greyIcon: require("@/assets/icons/friends_grey.svg"),
	},
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const grow = LinearTransition.duration(250);

export default function Navbar() {
	const pathname = usePathname();
	const insets = useSafeAreaInsets();
	const bottomSpace = Math.max(navHeight - 76, insets.bottom - 15);

	return (
		<View style={[styles.nav, { height: 76 + bottomSpace, paddingBottom: bottomSpace }]}>
			{tabs.map((tab) => {
				const isActive = pathname === tab.href;

				return (
					<Link key={tab.href} href={tab.href} asChild>
						<AnimatedPressable
							layout={grow}
							accessibilityRole="tab"
							accessibilityLabel={tab.label}
							accessibilityState={{ selected: isActive }}
							style={StyleSheet.flatten([styles.tab, isActive && styles.activeTab])}
						>
							<Animated.View layout={grow}>
								<Image
									source={isActive ? tab.greenIcon : tab.greyIcon}
									style={isActive ? styles.activeIcon : styles.icon}
									contentFit="contain"
								/>
							</Animated.View>
							{isActive && (
								<Animated.Text entering={FadeIn.duration(200).delay(80)} numberOfLines={1} style={styles.label}>
									{tab.label}
								</Animated.Text>
							)}
						</AnimatedPressable>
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
		flexDirection: "row",
		justifyContent: "center",
		alignItems: "center",
		gap: 16,
		backgroundColor: colors.background,
		borderTopLeftRadius: sizes.radiusLarge,
		borderTopRightRadius: sizes.radiusLarge,
	},
	tab: {
		height: 45,
		minWidth: 45,
		borderRadius: 23,
		borderWidth: 1,
		borderColor: colors.green,
		backgroundColor: colors.green,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: 8,
		overflow: "hidden",
		transitionProperty: "backgroundColor",
		transitionDuration: 200,
	},
	activeTab: {
		height: 46,
		paddingHorizontal: 15,
		borderRadius: 22,
		backgroundColor: colors.background,
	},
	icon: {
		width: 22,
		height: 22,
	},
	activeIcon: {
		width: 18,
		height: 18,
	},
	label: {
		color: colors.green,
		fontFamily: fonts.body,
		fontSize: sizes.textLarge,
		lineHeight: 28,
	},
});
