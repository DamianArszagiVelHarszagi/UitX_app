import { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import SwipeCard from "./swipecard";
import { headerHeight } from "./header";
import { navHeight } from "./nav";

// Verticale feed met één kaart per pagina.
export default function EventFeed({ events, onSave, onEnd }) {
	const [pageHeight, setPageHeight] = useState(0);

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
					renderItem={({ item }) => (
						<View style={[styles.page, { height: pageHeight }]}>
							<SwipeCard event={item} onSave={() => onSave(item)} />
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
		// De kaart staat volledig boven de navbar, met een kleine marge.
		paddingBottom: navHeight + 12,
		paddingHorizontal: 18,
		alignItems: "center",
	},
});
