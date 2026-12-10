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
		whiteIcon: require("@/assets/icons/home_white.svg"),
	},
	{
		href: "/browse",
		label: "Ontdekken",
		greenIcon: require("@/assets/icons/browse_green.svg"),
		whiteIcon: require("@/assets/icons/browse_white.svg"),
	},
	{
		href: "/map",
		label: "Kaart",
		greenIcon: require("@/assets/icons/map_green.svg"),
		whiteIcon: require("@/assets/icons/map_white.svg"),
	},
	{
		href: "/friends",
		label: "Vrienden",
		greenIcon: require("@/assets/icons/friends_green.svg"),
		whiteIcon: require("@/assets/icons/friends_white.svg"),
	},
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Het actieve tabje groeit zacht open (breedte en kleur), de naam fadet in.
const grow = LinearTransition.duration(250);

export default function Navbar() {
	// geen hiddenOn meer nodig: detail, settings enz liggen als stack-scherm over de tabs en bedekken de navbar al
	const pathname = usePathname();
	const insets = useSafeAreaInsets();
	// android met 3 knoppen: anders vallen de tabjes eronder. 15 = ruimte onder het tabje (76 - 46) / 2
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
							// Link met asChild aanvaardt geen lijst van stijlen (Expo Router), dus eerst samenvoegen.
							style={StyleSheet.flatten([styles.tab, isActive && styles.activeTab])}
						>
							<Animated.View layout={grow}>
								<Image
									source={isActive ? tab.greenIcon : tab.whiteIcon}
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

// Maten uit Figma (navbar 76 hoog, rondjes 45, actief tabje 46 met rand). De 24 extra onderaan is ruimte voor de systeembalk (meer bij android met 3 knoppen).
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
