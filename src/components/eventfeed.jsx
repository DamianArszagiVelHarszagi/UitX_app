import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import SwipeCard from "./swipecard";
import { headerHeight } from "./header";
import { navHeight } from "./nav";

// Verticale feed met één kaart per pagina. Is een kaart weg, dan schuift de volgende zacht omhoog.
export default function EventFeed({ events, onSwipe, onEnd }) {
	const [pageHeight, setPageHeight] = useState(0);

	return (
		<View style={styles.feed} onLayout={(e) => setPageHeight(e.nativeEvent.layout.height)}>
			{/* Pas tonen als de hoogte gekend is, anders groeien de kaarten zichtbaar open. */}
			{pageHeight > 0 ? (
				<Animated.FlatList
					data={events}
					keyExtractor={(event) => String(event.id)}
					pagingEnabled
					showsVerticalScrollIndicator={false}
					windowSize={3}
					itemLayoutAnimation={LinearTransition.duration(300)}
					onEndReached={onEnd}
					onEndReachedThreshold={2}
					renderItem={({ item }) => (
						<View style={[styles.page, { height: pageHeight }]}>
							<SwipeCard event={item} onSwipe={(answer) => onSwipe(item, answer)} />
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
		// De kaart loopt een beetje door achter de navbar, zoals in het design.
		paddingBottom: navHeight - 32,
		paddingHorizontal: 18,
		alignItems: "center",
	},
});
