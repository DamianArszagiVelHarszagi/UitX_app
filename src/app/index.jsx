import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import EventFeed from "@/components/eventfeed";
import { StyleSheet, Text, View } from "react-native";
import Header from "@/components/header";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
	const [Feedkey, setFeedkey] = useState(0);
	const [events, setEvents] = useState(null);

	useFocusEffect(
		useCallback(() => {
			api("/events")
				.then((json) => setEvents(json.data.map(toEvent)))
				.catch(() => setEvents([]));
			return () => {
				setFeedkey((key) => key + 1);
			};
		}, []),
	);
	return (
		<View style={styles.screen}>
			<SafeAreaView style={styles.feed} edges={["top"]}>
				{events && events.length > 0 ? (
					<EventFeed key={Feedkey} events={events} />
				) : (
					<Text style={styles.message}>
						{events ? "Geen events gevonden" : "Laden..."}
					</Text>
				)}
			</SafeAreaView>
			<Header />
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: "#40404A",
	},
	feed: {
		flex: 1,
		justifyContent: "center",
	},
	message: {
		color: "#fff",
		fontSize: 16,
		textAlign: "center",
	},
});
