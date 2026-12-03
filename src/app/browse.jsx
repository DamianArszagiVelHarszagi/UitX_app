import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
	FlatList,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import { EventCard } from "@/components/ui";
import Filters from "@/components/filters";
import SmallHeader, { smallHeaderHeight } from "@/components/smallheader";
import { navHeight } from "@/components/nav";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";

export default function BrowseScreen() {
	const router = useRouter();
	const [search, setSearch] = useState("");
	const [filters, setFilters] = useState({
		category: "",
		when: "",
		city: "",
		price_max: "",
		free: "",
	});
	const [events, setEvents] = useState([]);
	const [jury, setJury] = useState([]);
	const [saved, setSaved] = useState({});

	useEffect(() => {
		const params = new URLSearchParams();
		if (search) params.append("search", search);
		Object.entries(filters).forEach(([key, value]) => {
			if (value) params.append(key, value);
		});
		api(`/events?${params}`)
			.then((json) => setEvents(json.data.map(toEvent)))
			.catch(() => setEvents([]));
	}, [search, filters]);

	useEffect(() => {
		api("/events/jury")
			.then((json) => setJury((json.data ?? json).map(toEvent)))
			.catch(() => setJury([]));
	}, []);

	async function toggleSave(event) {
		const isSaved = saved[event.id] ?? event.myStatus === "saved";
		setSaved({ ...saved, [event.id]: !isSaved });
		await api(`/events/${event.id}/save`, {
			method: isSaved ? "DELETE" : "POST",
		}).catch(() => {});
	}

	const first = events[0];

	return (
		<View style={styles.container}>
			<ScrollView contentContainerStyle={styles.content}>
				<SmallHeader title="Ontdekken" />
				<View style={styles.search}>
					<Ionicons name="search" size={18} color="#1EFF00" />
					<TextInput
						style={styles.searchInput}
						placeholder="Zoek activiteiten of een stad"
						placeholderTextColor="#8E8E93"
						value={search}
						onChangeText={setSearch}
					/>
				</View>
				<Filters value={filters} onChange={setFilters} />
				{first ? (
					<View style={styles.padded}>
						<EventCard
							photo={first.photo}
							tag={first.category}
							title={first.title}
							date={first.dateText}
							place={first.city}
							saved={saved[first.id] ?? first.myStatus === "saved"}
							onSave={() => toggleSave(first)}
							onPress={() => router.push(`/event/${first.id}`)}
						/>
					</View>
				) : (
					<Text style={[styles.padded, styles.empty]}>
						Geen activiteiten gevonden
					</Text>
				)}
				<Pressable
					style={[styles.padded, styles.juryTitleRow]}
					onPress={() => router.push("/category/jury")}
				>
					<Text style={styles.juryTitle}>Gekozen door de jongerenjury</Text>
					<Ionicons name="chevron-forward" size={22} color="#1EFF00" />
				</Pressable>
				<FlatList
					horizontal
					data={jury}
					keyExtractor={(event) => String(event.id)}
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={styles.juryRow}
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
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: "#40404A" },
	content: {
		paddingTop: smallHeaderHeight + 40,
		paddingBottom: navHeight + 40,
		gap: 16,
	},
	padded: { marginHorizontal: 16 },
	search: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		marginHorizontal: 16,
		height: 40,
		paddingHorizontal: 14,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: "#1EFF00",
		backgroundColor: "#FFFFFF",
	},
	searchInput: { flex: 1, fontSize: 16, color: "#000000" },
	empty: { color: "#FFFFFF", fontSize: 16 },
	juryTitleRow: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
	},
	juryTitle: { fontFamily: "Reservation-Wide", fontSize: 18, color: "#FFFFFF" },
	juryRow: { paddingHorizontal: 16, gap: 12 },
});
