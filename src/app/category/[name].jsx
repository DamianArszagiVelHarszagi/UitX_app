import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Button, EmptyState, EventCard } from "@/components/ui";
import { navHeight } from "@/components/nav";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";

const titles = {
	jury: "Gekozen door de jongerenjury",
	concert: "Concerten",
	festival: "Festival",
	nightlife: "Nightlife",
	expo: "Expo",
	theater: "Theater",
	film: "Film",
	workshop: "Workshop",
	markt: "Markt",
};

export default function CategoryScreen() {
	const router = useRouter();
	const { name } = useLocalSearchParams();
	const [events, setEvents] = useState([]);
	const [saved, setSaved] = useState({});

	useEffect(() => {
		const path = name === "jury" ? "/events/jury" : `/events?category=${name}`;
		api(path)
			.then((json) => setEvents((json.data ?? json).map(toEvent)))
			.catch(() => setEvents([]));
	}, [name]);

	async function toggleSave(event) {
		const isSaved = saved[event.id] ?? event.myStatus === "saved";
		setSaved({ ...saved, [event.id]: !isSaved });
		await api(`/events/${event.id}/save`, { method: isSaved ? "DELETE" : "POST" }).catch(() => {});
	}

	return (
		<View style={styles.container}>
			<FlatList
				ListHeaderComponent={
					<>
						<Button label="Terug" onPress={() => router.back()} style={styles.back} />
						<Text style={styles.title}>{titles[name] ?? name}</Text>
					</>
				}
				data={events}
				numColumns={2}
				keyExtractor={(event) => String(event.id)}
				columnWrapperStyle={styles.column}
				contentContainerStyle={styles.list}
				ListEmptyComponent={
					<EmptyState
						title="Geen activiteiten gevonden"
						text="Pas je filters aan of probeer iets anders."
						actionLabel="Wis alle filters"
						onAction={() => router.back()}
					/>
				}
				renderItem={({ item }) => (
					<EventCard
						variant="grid"
						photo={item.photo}
						title={item.title}
						date={item.dateText}
						price={item.priceText}
						saved={saved[item.id] ?? item.myStatus === "saved"}
						onSave={() => toggleSave(item)}
						onPress={() => router.push(`/event/${item.id}`)}
					/>
				)}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: "#40404A" },
	back: { alignSelf: "flex-start", marginLeft: 16 },
	title: { fontFamily: "Reservation-Wide", fontSize: 28, color: "#FFFFFF", margin: 16 },
	list: { paddingTop: 60, paddingBottom: navHeight + 40, gap: 16 },
	column: { justifyContent: "space-around" },
});
