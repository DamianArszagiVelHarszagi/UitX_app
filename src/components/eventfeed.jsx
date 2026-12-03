import SwipeCard from "./swipecard";
import { useState, useRef } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { headerHeight } from "./header";
import { navHeight } from "./nav";
import { api } from "@/lib/api";

export default function EventFeed({ events }) {
	const listRef = useRef(null);
	const [pageHeight, setPageHeight] = useState(0);

	function handleSwipe(answer, event, index) {
		const action = answer === "join" ? "going" : "save";
		api(`/events/${event.id}/${action}`, { method: "POST" }).catch(() => {});
		const nextIndex = index + 1;
		if (nextIndex < events.length) {
			listRef.current.scrollToOffset({ offset: nextIndex * pageHeight });
		}
	}
	return (
		<FlatList
			ref={listRef}
			pagingEnabled
			showsVerticalScrollIndicator={false}
			windowSize={3}
			onLayout={(e) => setPageHeight(e.nativeEvent.layout.height)}
			data={events}
			keyExtractor={(event) => String(event.id)}
			renderItem={({ item, index }) => (
				<View style={[styles.page, { height: pageHeight }]}>
					<SwipeCard
						event={item}
						onSwipe={(answer) => handleSwipe(answer, item, index)}
					/>
				</View>
			)}
		/>
	);
}
const styles = StyleSheet.create({
	page: {
		paddingTop: headerHeight + 12,
		paddingBottom: navHeight - 32,
		paddingHorizontal: 24,
		alignItems: "center",
		justifyContent: "center",
	},
});
