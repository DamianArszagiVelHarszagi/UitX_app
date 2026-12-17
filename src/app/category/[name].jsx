import { Image } from "expo-image";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	FlatList,
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, EventCard } from "@/components/ui";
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

const emptyResult = { name: null, events: [], error: null, page: 1, lastPage: 1 };

export default function CategoryScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const { name } = useLocalSearchParams();
	const isKnown = Object.keys(titles).includes(name);
	const [result, setResult] = useState(emptyResult);
	const loadingMore = useRef(false);
	const [reload, setReload] = useState(0);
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
		if (!isKnown) return;
		let ignore = false;
		const path = name === "jury" ? "/events/jury" : `/events?category=${name}`;
		api(path)
			.then((json) => {
				if (ignore) return;
				const events = (json.data ?? json).map(toEvent);
				const lastPage = json.last_page ?? 1;
				setResult({ name, events, error: null, page: 1, lastPage });
			})
			.catch((error) => {
				if (!ignore) setResult({ name, events: [], error, page: 1, lastPage: 1 });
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
		} catch (error) {
			setSaved((old) => ({ ...old, [event.id]: wasSaved }));
			Alert.alert("Bewaren niet gelukt", error.message);
		}
	}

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
	const cardWidth = (width - 48) / 2;

	let empty;
	if (isLoading) {
		empty = <ActivityIndicator size="large" color="#1EFF00" style={styles.loading} />;
	} else if (isCurrent && result.error) {
		empty = (
			<EmptyState
				title="Niet gelukt"
				text={result.error.message}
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
						<Pressable
							onPress={goBack}
							hitSlop={8}
							accessibilityRole="button"
							style={({ pressed }) => [styles.back, pressed && styles.pressed]}
						>
							<Image
								source={require("@/assets/icons/terug_grey.svg")}
								style={styles.backIcon}
								contentFit="contain"
							/>
							<Text style={styles.backLabel}>Terug</Text>
						</Pressable>
						<Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
							{isKnown ? titles[name] : "Activiteiten"}
						</Text>
					</View>
				}
				data={events}
				numColumns={2}
				keyExtractor={(event) => String(event.id)}
				columnWrapperStyle={styles.column}
				contentContainerStyle={[styles.list, { paddingTop: insets.top + 24 }]}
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
	header: { paddingHorizontal: 16, gap: 24 },
	// geen Button, die heeft label 18 en hier moet het 16 zijn
	back: {
		alignSelf: "flex-start",
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderRadius: 15,
		backgroundColor: "#1EFF00",
	},
	pressed: { opacity: 0.8 },
	backIcon: { width: 10, height: 14 },
	backLabel: { fontFamily: "Reservation-Wide", fontSize: 16, color: "#40404A" },
	title: { fontFamily: "Reservation-Wide", fontSize: 20, color: "#FFFFFF" },
	list: { paddingBottom: navHeight + 32, gap: 24 },
	column: { paddingHorizontal: 16, gap: 16 },
	loading: { marginTop: 40 },
});
