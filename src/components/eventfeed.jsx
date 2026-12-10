import { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SwipeCard from "@/components/swipecard";
import { headerHeight } from "@/components/header";
import { navHeight } from "@/components/nav";

// Waar de dubbele pijl staat boven de navbar: 12 marge + 16 padding onderaan de kaart + 21 organizer-regel + 10 gap.
// Moet gelijk blijven met arrowSpace en organizer in swipecard.jsx.
const arrowBottom = 12 + 16 + 21 + 10;

// Verticale feed met één kaart per pagina.
export default function EventFeed({ events, onSave, onEnd, footer }) {
	const [pageHeight, setPageHeight] = useState(0);
	const insets = useSafeAreaInsets();
	// echte hoogte van de navbar, zelfde rekensom als in nav.jsx: android met 3 knoppen is hoger dan navHeight
	const navSpace = 76 + Math.max(navHeight - 76, insets.bottom - 15);
	// de kaart staat volledig boven de navbar, met 12 marge
	const pageStyle = [styles.page, { height: pageHeight, paddingBottom: navSpace + 12 }];

	return (
		<View style={styles.feed} onLayout={(e) => setPageHeight(e.nativeEvent.layout.height)}>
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
					ListFooterComponent={<View style={[pageStyle, styles.footer]}>{footer}</View>}
					renderItem={({ item }) => (
						<View style={pageStyle}>
							<SwipeCard event={item} onSave={() => onSave(item)} />
						</View>
					)}
				/>
			) : null}
			{/* Eén vaste pijl boven de feed, alleen een hint om te scrollen. Niet klikbaar. */}
			<View
				style={[styles.arrow, { bottom: navSpace + arrowBottom }]}
				pointerEvents="none"
				importantForAccessibility="no-hide-descendants"
				accessibilityElementsHidden
			>
				<Animated.View style={styles.arrowBounce}>
					<Ionicons name="chevron-up" size={18} color="#FFFFFF" style={styles.arrowTop} />
					<Ionicons name="chevron-up" size={18} color="#FFFFFF" />
				</Animated.View>
			</View>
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
	arrow: {
		position: "absolute",
		left: 0,
		right: 0,
		alignItems: "center",
	},
	// zacht op en neer, CSS-animatie van Reanimated 4 (zoals in filters.jsx)
	arrowBounce: {
		animationName: {
			from: { transform: [{ translateY: 0 }] },
			to: { transform: [{ translateY: -4 }] },
		},
		animationDuration: 700,
		animationDirection: "alternate",
		animationIterationCount: "infinite",
		animationTimingFunction: "ease-in-out",
	},
	arrowTop: {
		marginBottom: -11,
	},
});
