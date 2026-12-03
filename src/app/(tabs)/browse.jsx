import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	FlatList,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, EventCard } from "@/components/ui";
import Filters from "@/components/filters";
import SmallHeader, { smallHeaderHeight } from "@/components/smallheader";
import { navHeight } from "@/components/nav";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";

const emptyFilters = {
	category: "",
	when: "",
	city: "",
	coordinates: "",
	distance: "",
	price_max: "",
	free: "",
};

// "concert" -> "Concert"
function capitalize(text) {
	return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

export default function BrowseScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const [search, setSearch] = useState("");
	const [filters, setFilters] = useState(emptyFilters);
	// events is null zolang de eerste lijst laadt.
	const [events, setEvents] = useState(null);
	const [failed, setFailed] = useState(false);
	const [reload, setReload] = useState(0);
	const [jury, setJury] = useState([]);
	const [saved, setSaved] = useState({});

	useEffect(() => {
		const params = new URLSearchParams();
		if (search.trim()) params.append("search", search.trim());
		Object.entries(filters).forEach(([key, value]) => {
			if (value) params.append(key, value);
		});

		// Wacht 300 ms na de laatste letter, zodat snel typen geen aanvraag per letter stuurt.
		// ignore: een trager antwoord van een oude zoekterm overschrijft de nieuwe lijst niet.
		let ignore = false;
		const timer = setTimeout(() => {
			api(`/events?${params}`)
				.then((json) => {
					if (ignore) return;
					setEvents(json.data.map(toEvent));
					setFailed(false);
				})
				.catch(() => {
					if (ignore) return;
					setEvents([]);
					setFailed(true);
				});
		}, 300);

		return () => {
			ignore = true;
			clearTimeout(timer);
		};
	}, [search, filters, reload]);

	useEffect(() => {
		api("/events/jury")
			.then((json) => setJury((json.data ?? json).map(toEvent)))
			.catch(() => setJury([]));
	}, [reload]);

	async function toggleSave(event) {
		const isSaved = saved[event.id] ?? event.myStatus === "saved";
		setSaved((old) => ({ ...old, [event.id]: !isSaved }));
		try {
			await api(`/events/${event.id}/save`, { method: isSaved ? "DELETE" : "POST" });
		} catch {
			setSaved((old) => ({ ...old, [event.id]: isSaved }));
			Alert.alert("Niet gelukt", "Bewaren is niet gelukt. Probeer het opnieuw.");
		}
	}

	function clearAll() {
		setSearch("");
		setFilters(emptyFilters);
	}

	const first = events?.[0];

	let main;
	if (first) {
		main = (
			<Animated.View key={first.id} entering={FadeInDown.duration(300)} style={styles.padded}>
				<EventCard
					photo={first.photo}
					tag={capitalize(first.category)}
					title={first.title}
					date={first.dateText}
					place={first.city}
					saved={saved[first.id] ?? first.myStatus === "saved"}
					onSave={() => toggleSave(first)}
					onPress={() => router.push({ pathname: "/detail", params: { id: first.id } })}
				/>
			</Animated.View>
		);
	} else if (failed) {
		main = (
			<Animated.View entering={FadeIn.duration(250)}>
				<EmptyState
					title="Geen verbinding"
					text="We konden de activiteiten niet laden. Kijk je internet na."
					actionLabel="Opnieuw proberen"
					onAction={() => setReload(reload + 1)}
				/>
			</Animated.View>
		);
	} else if (events) {
		main = (
			<Animated.View entering={FadeIn.duration(250)}>
				<EmptyState
					title="Geen activiteiten gevonden"
					text="Probeer een andere categorie of wis je filters."
					actionLabel="Wis alle filters"
					onAction={clearAll}
				/>
			</Animated.View>
		);
	} else {
		main = <ActivityIndicator size="large" color="#1EFF00" style={styles.loading} />;
	}

	return (
		<View style={styles.container}>
			<ScrollView
				contentContainerStyle={[styles.content, { paddingTop: insets.top + smallHeaderHeight - 16 }]}
				keyboardShouldPersistTaps="handled"
				keyboardDismissMode="on-drag"
			>
				<SmallHeader title="Ontdekken" />
				<View style={styles.search}>
					<Ionicons name="search" size={20} color="#1EFF00" />
					<TextInput
						style={styles.searchInput}
						placeholder="Zoek activiteiten of een stad"
						placeholderTextColor="#8E8E93"
						value={search}
						onChangeText={setSearch}
						returnKeyType="search"
						autoCorrect={false}
					/>
				</View>
				<Filters value={filters} onChange={setFilters} />
				{main}
				{jury.length > 0 ? (
					<>
						<Pressable
							style={[styles.padded, styles.juryTitleRow]}
							onPress={() => router.push("/category/jury")}
						>
							<Text style={styles.juryTitle}>Gekozen door de jongerenjury</Text>
							<Ionicons name="chevron-forward" size={24} color="#1EFF00" />
						</Pressable>
						<FlatList
							horizontal
							data={jury}
							keyExtractor={(event) => String(event.id)}
							showsHorizontalScrollIndicator={false}
							contentContainerStyle={styles.juryRow}
							renderItem={({ item, index }) => (
								<Animated.View entering={FadeInDown.delay(Math.min(index, 4) * 60).duration(250)}>
									<EventCard
										variant="grid"
										photo={item.photo}
										title={item.title}
										date={item.dateText}
										price={item.priceText}
										saved={saved[item.id] ?? item.myStatus === "saved"}
										onSave={() => toggleSave(item)}
										onPress={() => router.push({ pathname: "/detail", params: { id: item.id } })}
										style={styles.juryCard}
									/>
								</Animated.View>
							)}
						/>
					</>
				) : null}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: "#40404A" },
	content: { paddingBottom: navHeight + 40, gap: 16 },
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
	searchInput: {
		flex: 1,
		paddingVertical: 0,
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		color: "#000000",
	},
	loading: { height: 220 },
	juryTitleRow: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		gap: 8,
		marginTop: 16,
	},
	juryTitle: { flex: 1, fontFamily: "Reservation-Wide", fontSize: 18, color: "#FFFFFF" },
	juryRow: { paddingHorizontal: 16, gap: 12 },
	juryCard: { width: 148 },
});
