import { useCallback, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import {
	Easing,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withSequence,
	withSpring,
	withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SwipeCard from "@/components/swipecard";
import { headerHeight } from "@/components/header";
import { navHeight } from "@/components/nav";
import { colors } from "@/styles/colors";

// pijl omlaag omgedraaid, er is geen pijl omhoog in assets
const chevron = require("@/assets/icons/chevron_down_grey.svg");
const swipeHintDelay = 900;
const swipeHintDistance = 40;
const scrollHintDelay = 1500;
const scrollHintDistance = -32;
const hintPush = { duration: 250, easing: Easing.out(Easing.cubic) };

export default function EventFeed({ events, onSave, onEnd, footer }) {
	const [pageHeight, setPageHeight] = useState(0);
	const insets = useSafeAreaInsets();
	const navSpace = 76 + Math.max(navHeight - 76, insets.bottom - 15);
	const pageStyle = [
		styles.page,
		{ height: pageHeight, paddingBottom: navSpace + 32 },
	];
	const hintX = useSharedValue(0);
	const hintY = useSharedValue(0);
	const reduceMotion = useReducedMotion();

	function stopHints() {
		hintX.set(withSpring(0));
		hintY.set(withSpring(0));
	}

	useFocusEffect(
		useCallback(() => {
			if (reduceMotion) return;
			hintX.set(
				withDelay(
					swipeHintDelay,
					withSequence(withTiming(swipeHintDistance, hintPush), withSpring(0)),
				),
			);
			hintY.set(
				withDelay(
					scrollHintDelay,
					withSequence(withTiming(scrollHintDistance, hintPush), withSpring(0)),
				),
			);
			return () => {
				hintX.set(withSpring(0));
				hintY.set(withSpring(0));
			};
		}, [hintX, hintY, reduceMotion]),
	);

	return (
		<View
			style={styles.feed}
			onLayout={(e) => setPageHeight(e.nativeEvent.layout.height)}
		>
			{pageHeight > 0 ? (
				<FlatList
					data={events}
					keyExtractor={(event) => String(event.id)}
					pagingEnabled
					showsVerticalScrollIndicator={false}
					windowSize={3}
					onEndReached={onEnd}
					onEndReachedThreshold={2}
					onScrollBeginDrag={stopHints}
					ListFooterComponent={
						<View style={[pageStyle, styles.footer]}>{footer}</View>
					}
					renderItem={({ item }) => (
						<View style={pageStyle}>
							<SwipeCard
								event={item}
								onSave={() => onSave(item)}
								hintX={hintX}
								hintY={hintY}
							/>
						</View>
					)}
				/>
			) : null}
			<View
				style={[styles.arrows, { bottom: navSpace + 8 }]}
				importantForAccessibility="no-hide-descendants"
				accessibilityElementsHidden
			>
				<Image source={chevron} tintColor={colors.white} style={styles.arrow} />
				<Image source={chevron} tintColor={colors.white} style={[styles.arrow, styles.arrowLow]} />
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	feed: {
		flex: 1,
	},
	page: {
		paddingTop: headerHeight + 16,
		paddingHorizontal: 16,
		alignItems: "center",
	},
	footer: {
		justifyContent: "center",
		alignItems: "stretch",
	},
	arrows: {
		position: "absolute",
		left: 0,
		right: 0,
		alignItems: "center",
		pointerEvents: "none",
	},
	arrow: {
		width: 14,
		height: 8.6,
		transform: [{ rotate: "180deg" }],
	},
	arrowLow: {
		marginTop: -3,
	},
});
