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
import { EmptyState, EventCard } from "@/components/ui";
import Filters from "@/components/filters";
import SmallHeader from "@/components/smallheader";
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

// Een rij per categorie (zonder filter). Dezelfde namen als in category/[name].jsx.
const categories = {
	concert: "Concerten",
	festival: "Festival",
	nightlife: "Nightlife",
	expo: "Expo",
	theater: "Theater",
	film: "Film",
	workshop: "Workshop",
	markt: "Markt",
	lezing: "Lezing",
	rondleiding: "Rondleiding",
	feest: "Feest",
	spel: "Spel",
	sport: "Sport",
};

// "concert" -> "Concert"
function capitalize(text) {
	return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

// Titel met pijltje (naar het volledige categorie-scherm) en een horizontale rij kaarten.
function EventRow({ title, events, href, saved, onSave }) {
	const router = useRouter();
	if (events.length === 0) return null;

	return (
		<>
			<Pressable style={[styles.padded, styles.rowTitleRow]} onPress={() => router.push(href)} disabled={!href}>
				<Text style={styles.rowTitle}>{title}</Text>
				{href ? <Ionicons name="chevron-forward" size={24} color="#1EFF00" /> : null}
			</Pressable>
			<FlatList
				horizontal
				data={events}
				keyExtractor={(event) => String(event.id)}
				showsHorizontalScrollIndicator={false}
				contentContainerStyle={styles.row}
				renderItem={({ item, index }) => (
					<Animated.View entering={FadeInDown.delay(Math.min(index, 4) * 60).duration(250)}>
						<EventCard
							variant="grid"
							photo={item.photo}
							title={item.title}
							date={item.dateText}
							price={item.priceText}
							saved={saved[item.id] ?? item.myStatus === "saved"}
							onSave={() => onSave(item)}
							onPress={() => router.push({ pathname: "/detail", params: { id: item.id } })}
							style={styles.rowCard}
						/>
					</Animated.View>
				)}
			/>
		</>
	);
}

export default function BrowseScreen() {
	const router = useRouter();
	const [search, setSearch] = useState("");
	const [filters, setFilters] = useState(emptyFilters);
	// events is null zolang de eerste lijst laadt.
	const [events, setEvents] = useState(null);
	const [failed, setFailed] = useState(false);
	const [reload, setReload] = useState(0);
	const [jury, setJury] = useState([]);
	// Per categorie de events van de eerste pagina, bv. { concert: [...], film: [...] }.
	const [rows, setRows] = useState({});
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
		for (const name of Object.keys(categories)) {
			api(`/events?category=${name}`)
				.then((json) => setRows((old) => ({ ...old, [name]: json.data.map(toEvent) })))
				.catch(() => {});
		}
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
	const isFiltering = search.trim() !== "" || Object.values(filters).some(Boolean);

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
				contentContainerStyle={styles.content}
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
				{isFiltering ? (
					<EventRow title="Meer resultaten" events={events?.slice(1) ?? []} saved={saved} onSave={toggleSave} />
				) : (
					<>
						<EventRow
							title="Gekozen door de jongerenjury"
							events={jury}
							href="/category/jury"
							saved={saved}
							onSave={toggleSave}
						/>
						{Object.entries(categories).map(([name, title]) => (
							<EventRow
								key={name}
								title={title}
								events={rows[name] ?? []}
								href={`/category/${name}`}
								saved={saved}
								onSave={toggleSave}
							/>
						))}
					</>
				)}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: "#40404A" },
	content: { paddingBottom: navHeight + 40, gap: 16 },
	padded: { marginHorizontal: 16 },
	search: {
		// De SmallHeader neemt zelf de ruimte bovenaan in. Het zoekveld schuift een beetje onder de header.
		marginTop: -16,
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
	rowTitleRow: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		gap: 8,
		marginTop: 16,
	},
	rowTitle: { flex: 1, fontFamily: "Reservation-Wide", fontSize: 18, color: "#FFFFFF" },
	row: { paddingHorizontal: 16, gap: 12 },
	rowCard: { width: 148 },
});
