import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import EventFeed from "@/components/eventfeed";
import Header, { headerHeight } from "@/components/header";
import { navHeight } from "@/components/nav";
import { EmptyState } from "@/components/ui";
import { colors } from "@/styles/colors";

// Laadt pagina's (20 events per pagina) tot er minstens 5 events zijn om te tonen.
// Geen foto: niet tonen (publiq). Al geswipet (going of save): niet opnieuw tonen.
// Een event kan tussen twee pagina's verschuiven: wat al in de lijst staat, komt er niet nog eens bij.
async function loadPages(firstPage) {
	const list = [];
	let page = firstPage;
	let lastPage = firstPage;
	while (page <= lastPage && list.length < 5) {
		const json = await api(`/events?page=${page}`);
		const events = (json?.data ?? []).map(toEvent);
		list.push(...events.filter((event) => event.photo && !event.myStatus && !list.some((item) => item.id === event.id)));
		lastPage = json?.last_page ?? page;
		page++;
	}
	return { list, nextPage: page, lastPage };
}

export default function HomeScreen() {
	const router = useRouter();
	const [events, setEvents] = useState(null);
	const [failed, setFailed] = useState(false);
	// Een nieuwe key bij het verlaten van Home: terug op Home begint de feed weer bovenaan.
	const [feedKey, setFeedKey] = useState(0);
	// Welke pagina we daarna laden, en of dat al bezig is.
	const pages = useRef({ nextPage: 1, lastPage: 1, loading: false });

	const loadEvents = useCallback(() => {
		setFailed(false);
		loadPages(1)
			.then((result) => {
				pages.current = { nextPage: result.nextPage, lastPage: result.lastPage, loading: false };
				setEvents(result.list);
			})
			.catch(() => setFailed(true));
	}, []);

	function loadMore() {
		const { nextPage, lastPage, loading } = pages.current;
		if (loading || nextPage > lastPage) return;
		pages.current.loading = true;
		loadPages(nextPage)
			.then((result) => {
				pages.current = { nextPage: result.nextPage, lastPage: result.lastPage, loading: false };
				setEvents((list) => [...list, ...result.list.filter((event) => !list.some((item) => item.id === event.id))]);
			})
			.catch(() => {
				pages.current.loading = false;
			});
	}

	useFocusEffect(
		useCallback(() => {
			loadEvents();
			return () => setFeedKey((key) => key + 1);
		}, [loadEvents]),
	);

	function setStatus(id, status) {
		setEvents((list) => list.map((item) => (item.id === id ? { ...item, myStatus: status } : item)));
	}

	function handleSave(event) {
		// Al bewaard: de kaart veert gewoon terug, geen nieuwe call.
		if (event.myStatus === "saved") return;
		setStatus(event.id, "saved");
		api(`/events/${event.id}/save`, { method: "POST" }).catch(() => setStatus(event.id, event.myStatus));
	}

	// Lukt een nieuwe poging niet terwijl er al events zijn, dan blijven die gewoon staan.
	let message = null;
	if (!events && failed) {
		message = (
			<EmptyState
				title="Oeps, dat lukte niet"
				text="We konden de events niet laden."
				actionLabel="Opnieuw proberen"
				onAction={loadEvents}
			/>
		);
	} else if (!events) {
		message = <ActivityIndicator size="large" color={colors.green} />;
	} else if (events.length === 0) {
		message = (
			<EmptyState
				title="Je hebt alles gezien"
				text="Kom later terug voor nieuwe events."
				actionLabel="Ontdek meer"
				onAction={() => router.push("/browse")}
			/>
		);
	}

	return (
		<View style={styles.screen}>
			<SafeAreaView style={styles.fill} edges={["top"]}>
				{message ? (
					<View style={styles.message}>{message}</View>
				) : (
					<Animated.View style={styles.fill} entering={FadeIn.duration(300)}>
						<EventFeed key={feedKey} events={events} onSave={handleSave} onEnd={loadMore} />
					</Animated.View>
				)}
			</SafeAreaView>
			<Header />
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: colors.background,
	},
	fill: {
		flex: 1,
	},
	message: {
		flex: 1,
		justifyContent: "center",
		paddingTop: headerHeight,
		paddingBottom: navHeight,
	},
});
