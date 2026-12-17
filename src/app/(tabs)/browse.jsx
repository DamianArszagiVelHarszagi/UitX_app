import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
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
import Filters, { emptyFilters } from "@/components/filters";
import SmallHeader from "@/components/smallheader";
import { navHeight } from "@/components/nav";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";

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

function capitalize(text) {
	return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

function EventRow({ title, events, href, isSaved, onSave }) {
	const router = useRouter();
	if (events.length === 0) return null;

	return (
		<>
			<Pressable
				style={[styles.padded, styles.rowTitleRow]}
				onPress={() => router.push(href)}
				disabled={!href}
			>
				<Text style={styles.rowTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
					{title}
				</Text>
				{href ? (
					<Image
						source={require("@/assets/icons/chevron_right_green.svg")}
						style={styles.chevron}
						contentFit="contain"
					/>
				) : null}
			</Pressable>
			<FlatList
				horizontal
				data={events}
				keyExtractor={(event) => String(event.id)}
				showsHorizontalScrollIndicator={false}
				style={styles.rowList}
				contentContainerStyle={styles.row}
				renderItem={({ item, index }) => (
					<Animated.View entering={FadeInDown.delay(Math.min(index, 4) * 60).duration(250)}>
						<EventCard
							variant="grid"
							photo={item.photo}
							title={item.title}
							date={item.dateText}
							price={item.priceText}
							saved={isSaved(item)}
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
	const [events, setEvents] = useState(null);
	const [loadError, setLoadError] = useState(null);
	const [reload, setReload] = useState(0);
	const [jury, setJury] = useState([]);
	const [rows, setRows] = useState({});
	const [saved, setSaved] = useState({});

	useFocusEffect(
		useCallback(() => {
			api("/me/events")
				.then((list) => setSaved(Object.fromEntries(list.map((row) => [row.event_id, row.is_saved]))))
				.catch(() => {});
		}, []),
	);

	function isSaved(event) {
		return saved[event.id] ?? false;
	}

	useEffect(() => {
		const params = new URLSearchParams();
		if (search.trim()) params.append("search", search.trim());
		Object.entries(filters).forEach(([key, value]) => {
			if (value) params.append(key, value);
		});

		let ignore = false;
		const timer = setTimeout(() => {
			api(`/events?${params}`)
				.then((json) => {
					if (ignore) return;
					setEvents(json.data.map(toEvent));
					setLoadError(null);
				})
				.catch((error) => {
					if (ignore) return;
					setEvents([]);
					setLoadError(error);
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
		const wasSaved = isSaved(event);
		setSaved((old) => ({ ...old, [event.id]: !wasSaved }));
		try {
			await api(`/events/${event.id}/save`, { method: wasSaved ? "DELETE" : "POST" });
		} catch (error) {
			setSaved((old) => ({ ...old, [event.id]: wasSaved }));
			Alert.alert("Bewaren niet gelukt", error.message);
		}
	}

	function clearAll() {
		setSearch("");
		setFilters(emptyFilters);
	}

	function retry() {
		setEvents(null);
		setLoadError(null);
		setReload(reload + 1);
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
					saved={isSaved(first)}
					onSave={() => toggleSave(first)}
					onPress={() => router.push({ pathname: "/detail", params: { id: first.id } })}
				/>
			</Animated.View>
		);
	} else if (loadError) {
		main = (
			<Animated.View entering={FadeIn.duration(250)}>
				<EmptyState
					title="Niet gelukt"
					text={loadError.message}
					actionLabel={loadError.status === 422 ? "Wis alle filters" : "Opnieuw proberen"}
					onAction={loadError.status === 422 ? clearAll : retry}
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
					<Image
						source={require("@/assets/icons/search_green.svg")}
						style={styles.searchIcon}
						contentFit="contain"
					/>
					<TextInput
						style={styles.searchInput}
						placeholder="Zoek activiteiten of een stad"
						placeholderTextColor="#999999"
						value={search}
						onChangeText={setSearch}
						returnKeyType="search"
						autoCorrect={false}
					/>
				</View>
				<Filters value={filters} onChange={setFilters} />
				<View style={styles.main}>{main}</View>
				{isFiltering ? (
					<EventRow
						title="Meer resultaten"
						events={events?.slice(1) ?? []}
						isSaved={isSaved}
						onSave={toggleSave}
					/>
				) : (
					<>
						<EventRow
							title="Gekozen door de jongerenjury"
							events={jury}
							href="/category/jury"
							isSaved={isSaved}
							onSave={toggleSave}
						/>
						{Object.entries(categories).map(([name, title]) => (
							<EventRow
								key={name}
								title={title}
								events={rows[name] ?? []}
								href={`/category/${name}`}
								isSaved={isSaved}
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
	content: { paddingBottom: navHeight + 32 },
	padded: { marginHorizontal: 16 },
	// filters hebben zelf 8 padding boven en onder, daarom 24 en 16
	search: {
		marginTop: -8,
		marginBottom: 24,
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
		marginHorizontal: 16,
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: 39,
		borderWidth: 1,
		borderColor: "#1EFF00",
		backgroundColor: "#FFFFFF",
	},
	searchIcon: { width: 14, height: 14 },
	searchInput: {
		flex: 1,
		padding: 0,
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		color: "#40404A",
	},
	main: { marginTop: 16 },
	loading: { height: 219 },
	rowTitleRow: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		gap: 16,
		minHeight: 44,
		marginTop: 32,
	},
	rowTitle: { flex: 1, fontFamily: "Reservation-Wide", fontSize: 20, color: "#FFFFFF" },
	chevron: { width: 10, height: 17 },
	rowList: { marginTop: 16 },
	row: { paddingHorizontal: 16, gap: 16 },
	rowCard: { width: 147 },
});
