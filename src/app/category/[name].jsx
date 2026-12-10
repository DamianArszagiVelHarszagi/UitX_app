import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	FlatList,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
	lezing: "Lezing",
	rondleiding: "Rondleiding",
	feest: "Feest",
	spel: "Spel",
	sport: "Sport",
};

// result.name: voor welke categorie de lijst is. Is dat een andere, dan laden we nog.
// page en lastPage: de backend geeft 20 events per pagina.
const emptyResult = { name: null, events: [], failed: false, page: 1, lastPage: 1 };

export default function CategoryScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const { name } = useLocalSearchParams();
	const isKnown = Object.keys(titles).includes(name);
	const [result, setResult] = useState(emptyResult);
	const loadingMore = useRef(false);
	const [reload, setReload] = useState(0);
	// saved = hartjes die je hier aanklikt, myEvents = { id: "saved" of "going" } uit /me/events
	const [saved, setSaved] = useState({});
	const [myEvents, setMyEvents] = useState(null);

	// zelfde als in browse: bij focus enkel /me/events opnieuw, zo blijven de pagina's die al geladen zijn gewoon staan
	// useCallback moet hier wel (expo router docs)
	useFocusEffect(
		useCallback(() => {
			api("/me/events")
				.then((list) => {
					// going wint van saved, zelfde als my_status in de backend
					const statuses = list.map((row) => [row.event_id, row.is_going ? "going" : "saved"]);
					setMyEvents(Object.fromEntries(statuses));
					setSaved({});
				})
				.catch(() => {});
		}, []),
	);

	// eerst wat je hier klikte, dan /me/events, en zolang da nog laadt my_status van de lijst
	function isSaved(event) {
		if (event.id in saved) return saved[event.id];
		if (myEvents) return myEvents[event.id] === "saved";
		return event.myStatus === "saved";
	}

	useEffect(() => {
		if (!isKnown) return;
		let ignore = false;
		const path = name === "jury" ? "/events/jury" : `/events?category=${name}`;
		api(path)
			.then((json) => {
				if (ignore) return;
				// /events geeft een pagina ({ data, last_page }), /events/jury een gewone lijst zonder pagina's
				const events = (json.data ?? json).map(toEvent);
				const lastPage = json.last_page ?? 1;
				setResult({ name, events, failed: false, page: 1, lastPage });
			})
			.catch(() => {
				if (!ignore) setResult({ name, events: [], failed: true, page: 1, lastPage: 1 });
			});
		return () => {
			ignore = true;
		};
	}, [name, isKnown, reload]);

	async function toggleSave(event) {
		const wasSaved = isSaved(event);
		setSaved((old) => ({ ...old, [event.id]: !wasSaved }));
		try {
			await api(`/events/${event.id}/save`, { method: wasSaved ? "DELETE" : "POST" });
		} catch {
			setSaved((old) => ({ ...old, [event.id]: wasSaved }));
			Alert.alert("Niet gelukt", "Bewaren is niet gelukt. Probeer het opnieuw.");
		}
	}

	// Onderaan de lijst: de volgende pagina erbij.
	// Publiq kan events tussen 2 pagina's verschuiven. Een event dat al in de lijst staat, komt er niet nog eens bij.
	function loadMore() {
		if (result.name !== name || loadingMore.current || result.page >= result.lastPage) return;
		loadingMore.current = true;
		const page = result.page + 1;
		api(`/events?category=${name}&page=${page}`)
			.then((json) => {
				setResult((old) => {
					if (old.name !== name) return old;
					const ids = new Set(old.events.map((event) => event.id));
					const newEvents = json.data.map(toEvent).filter((event) => !ids.has(event.id));
					return { ...old, events: [...old.events, ...newEvents], page };
				});
			})
			.catch(() => {})
			.finally(() => {
				loadingMore.current = false;
			});
	}

	function goBack() {
		if (router.canGoBack()) router.back();
		else router.replace("/browse");
	}

	function retry() {
		setResult(emptyResult);
		setReload(reload + 1);
	}

	const isCurrent = result.name === name;
	const isLoading = isKnown && !isCurrent;
	const events = isCurrent ? result.events : [];
	// 2 kolommen: 16 marge links en rechts, 12 tussen de kaarten.
	const cardWidth = (width - 44) / 2;

	let empty;
	if (isLoading) {
		empty = <ActivityIndicator size="large" color="#1EFF00" style={styles.loading} />;
	} else if (isCurrent && result.failed) {
		empty = (
			<EmptyState
				title="Geen verbinding"
				text="We konden de activiteiten niet laden. Kijk je internet na."
				actionLabel="Opnieuw proberen"
				onAction={retry}
			/>
		);
	} else {
		empty = (
			<EmptyState
				title="Geen activiteiten gevonden"
				text="Hier staat nu niets. Kijk later nog eens of probeer een andere categorie."
				actionLabel="Terug naar Ontdekken"
				onAction={goBack}
			/>
		);
	}

	return (
		<View style={styles.container}>
			<FlatList
				key={name}
				ListHeaderComponent={
					<View style={styles.header}>
						<Button
							label="Terug"
							icon={<Ionicons name="chevron-back" size={20} color="#FFFFFF" />}
							onPress={goBack}
							style={styles.back}
						/>
						<Text style={styles.title}>{isKnown ? titles[name] : "Activiteiten"}</Text>
					</View>
				}
				data={events}
				numColumns={2}
				keyExtractor={(event) => String(event.id)}
				columnWrapperStyle={styles.column}
				contentContainerStyle={[styles.list, { paddingTop: insets.top + 16 }]}
				onEndReached={loadMore}
				onEndReachedThreshold={1}
				ListEmptyComponent={<Animated.View entering={FadeIn.duration(250)}>{empty}</Animated.View>}
				renderItem={({ item, index }) => (
					<Animated.View entering={FadeInDown.delay(Math.min(index, 5) * 60).duration(250)}>
						<EventCard
							variant="grid"
							photo={item.photo}
							title={item.title}
							date={item.dateText}
							price={item.priceText}
							saved={isSaved(item)}
							onSave={() => toggleSave(item)}
							onPress={() => router.push({ pathname: "/detail", params: { id: item.id } })}
							style={{ width: cardWidth }}
						/>
					</Animated.View>
				)}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: "#40404A" },
	header: { paddingHorizontal: 16, gap: 20 },
	back: { alignSelf: "flex-start", height: 36, paddingHorizontal: 12, gap: 4, borderRadius: 10 },
	title: { fontFamily: "Reservation-Wide", fontSize: 28, color: "#FFFFFF" },
	list: { paddingBottom: navHeight + 40, gap: 24 },
	column: { paddingHorizontal: 16, gap: 12 },
	loading: { marginTop: 40 },
});
