import { useCallback, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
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

// 2 wiggles bij binnenkomst op Home: eerst een duwtje naar rechts (swipen kan), dan een liftje omhoog (scrollen kan)
const swipeHintDelay = 900; // de FadeIn van 300 ms zit erin
const swipeHintDistance = 40; // "Bewaren" komt pas veel later, dus die blijft weg
// apart starten en nie achter wiggle 1 in 1 reeks: een veer telt pas laat als klaar, dan zit er een dode pauze tussen
const scrollHintDelay = 1500;
const scrollHintDistance = -32; // omhoog, de volgende kaart zie je nog nie, enkel de richting
const hintPush = { duration: 250, easing: Easing.out(Easing.cubic) };

// Verticale feed met één kaart per pagina.
export default function EventFeed({ events, onSave, onEnd, footer }) {
	const [pageHeight, setPageHeight] = useState(0);
	const insets = useSafeAreaInsets();
	// echte hoogte van de navbar, zelfde rekensom als in nav.jsx: android met 3 knoppen is hoger dan navHeight
	const navSpace = 76 + Math.max(navHeight - 76, insets.bottom - 15);
	// de kaart staat volledig boven de navbar, met 12 marge
	const pageStyle = [
		styles.page,
		{ height: pageHeight, paddingBottom: navSpace + 12 },
	];
	const hintX = useSharedValue(0);
	const hintY = useSharedValue(0);
	const reduceMotion = useReducedMotion();

	function stopHints() {
		// .set() stopt ook een withDelay die nog wacht. Nie cancelAnimation, dan blijft de kaart scheef staan
		hintX.set(withSpring(0));
		hintY.set(withSpring(0));
	}

	// geen events of pageHeight in de deps, anders begint de reeks opnieuw bij loadMore of bij de eerste meting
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
			{/* Pas tonen als de hoogte gekend is, anders groeien de kaarten zichtbaar open. */}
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
		</View>
	);
}

const styles = StyleSheet.create({
	feed: {
		flex: 1,
	},
	page: {
		paddingTop: headerHeight + 12,
		paddingHorizontal: 18,
		alignItems: "center",
	},
	footer: {
		justifyContent: "center",
		alignItems: "stretch",
	},
});
