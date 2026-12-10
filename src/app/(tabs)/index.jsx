import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import Animated, { FadeIn, FadeInUp, FadeOutUp } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import EventFeed from "@/components/eventfeed";
import Header, { headerHeight } from "@/components/header";
import { navHeight } from "@/components/nav";
import { EmptyState } from "@/components/ui";
import { colors, fonts } from "@/styles/colors";

// Laadt pagina's (20 events per pagina) tot er minstens 5 events zijn om te tonen.
// Geen foto: niet tonen (publiq). Bewaarde events blijven erin met de marker "Bewaard".
// Een event kan tussen twee pagina's verschuiven: wat al in de lijst staat, komt er niet nog eens bij.
async function loadPages(firstPage) {
	const list = [];
	let page = firstPage;
	let lastPage = firstPage;
	while (page <= lastPage && list.length < 5) {
		const json = await api(`/events?page=${page}`);
		// is_saved en is_going apart en nie myStatus: bewaard EN going geeft myStatus "going"
		const events = (json?.data ?? []).map((item) => ({
			...toEvent(item),
			isSaved: item.is_saved,
			isGoing: item.is_going,
		}));
		const newEvents = events.filter((event) => {
			const alreadyInList = list.some((item) => item.id === event.id);
			// going events niet terug in de feed, die heb je al gepland
			const showable = event.photo && !event.isGoing;
			return showable && !alreadyInList;
		});
		list.push(...newEvents);
		lastPage = json?.last_page ?? page;
		page++;
	}
	return { list, nextPage: page, lastPage };
}

export default function HomeScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const [events, setEvents] = useState(null);
	const [failed, setFailed] = useState(false);
	// Welke pagina we daarna laden, of dat al bezig is, en of de feed er al is.
	const pages = useRef({ nextPage: 1, lastPage: 1, loading: false, loaded: false });
	// Onderaan de feed: null (laden), "failed" of "done" (geen pagina's meer).
	const [end, setEnd] = useState(null);
	// Melding bovenaan: "saved", "failed" of null.
	const [toast, setToast] = useState(null);

	const loadEvents = useCallback(() => {
		// al aan het laden (ook loadMore): niet nog eens starten, anders lopen de pagina's door elkaar
		if (pages.current.loading) return;
		pages.current.loading = true;
		setFailed(false);
		loadPages(1)
			.then((result) => {
				pages.current = {
					nextPage: result.nextPage,
					lastPage: result.lastPage,
					loading: false,
					loaded: true,
				};
				setEvents(result.list);
				setEnd(result.nextPage > result.lastPage ? "done" : null);
			})
			.catch(() => {
				pages.current.loading = false;
				setFailed(true);
			});
	}, []);

	function loadMore() {
		const { nextPage, lastPage, loading } = pages.current;
		if (loading || nextPage > lastPage) return;
		pages.current.loading = true;
		setEnd(null);
		loadPages(nextPage)
			.then((result) => {
				pages.current = {
					nextPage: result.nextPage,
					lastPage: result.lastPage,
					loading: false,
					loaded: true,
				};
				setEvents((list) => {
					const ids = new Set(list.map((event) => event.id));
					const newEvents = result.list.filter((event) => !ids.has(event.id));
					return [...list, ...newEvents];
				});
				setEnd(result.nextPage > result.lastPage ? "done" : null);
			})
			.catch(() => {
				pages.current.loading = false;
				setEnd("failed");
			});
	}

	// useCallback moet blijven, ook met de React Compiler: Expo Router vraagt het, anders draait dit bij elke render.
	useFocusEffect(
		useCallback(() => {
			// eerste keer de feed laden. Terug op Home (bv. van detail) enkel bewaard/going updaten, zo blijf je op dezelfde kaart
			// /me/events blijft nodig: op detail kan je (ont)bewaren of ik ga zetten, de feed zelf weet dat nie
			if (!pages.current.loaded) {
				loadEvents();
				return;
			}
			api("/me/events")
				.then((mine) => {
					setEvents((list) =>
						list
							.map((event) => {
								const entry = mine.find((item) => item.event_id === event.id);
								return { ...event, isSaved: Boolean(entry?.is_saved), isGoing: Boolean(entry?.is_going) };
							})
							// ik ga gezet op detail: weg uit de feed
							.filter((event) => !event.isGoing),
					);
				})
				.catch(() => {});
		}, [loadEvents]),
	);

	function setSaved(id, isSaved) {
		setEvents((list) => list.map((item) => (item.id === id ? { ...item, isSaved } : item)));
	}

	function handleSave(event) {
		// Al bewaard (kan nog via de actie van de schermlezer): geen nieuwe call.
		if (event.isSaved) return;
		setSaved(event.id, true);
		api(`/events/${event.id}/save`, { method: "POST" })
			.then(() => setToast("saved"))
			.catch((error) => {
				setSaved(event.id, false);
				// bij 401 gaat de app al zelf naar login, dan geen melding
				if (error.status !== 401) setToast("failed");
			});
	}

	// De melding gaat na 3 sec vanzelf weg. Een nieuwe melding begint opnieuw te tellen.
	useEffect(() => {
		if (!toast) return;
		const timer = setTimeout(() => setToast(null), 3000);
		return () => clearTimeout(timer);
	}, [toast]);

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

	// De laatste pagina van de feed: laden, fout of alles gezien.
	let footer = <ActivityIndicator size="large" color={colors.green} />;
	if (end === "failed") {
		footer = (
			<EmptyState
				title="Oeps, dat lukte niet"
				text="We konden niet meer events laden."
				actionLabel="Opnieuw proberen"
				onAction={loadMore}
			/>
		);
	} else if (end === "done") {
		footer = (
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
						<EventFeed events={events} onSave={handleSave} onEnd={loadMore} footer={footer} />
					</Animated.View>
				)}
			</SafeAreaView>
			<Header />
			{toast ? (
				<Animated.View
					style={[styles.toast, { top: insets.top + 8 }]}
					entering={FadeInUp.duration(250)}
					exiting={FadeOutUp.duration(250)}
					accessibilityRole="alert"
					accessibilityLiveRegion="polite"
				>
					<Text style={styles.toastText}>
						{toast === "saved" ? "Bewaard in je profiel" : "Niet bewaard, check je verbinding"}
					</Text>
					{toast === "saved" ? (
						<Pressable
							style={styles.toastButton}
							hitSlop={8}
							accessibilityRole="button"
							onPress={() => router.navigate({ pathname: "/profile", params: { tab: "saved" } })}
						>
							<Text style={styles.toastButtonText}>Bekijk</Text>
						</Pressable>
					) : null}
				</Animated.View>
			) : null}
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
	toast: {
		position: "absolute",
		left: 16,
		right: 16,
		minHeight: 56,
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		paddingVertical: 8,
		paddingLeft: 16,
		paddingRight: 8,
		borderRadius: 12,
		backgroundColor: colors.purple,
		elevation: 6,
	},
	toastText: {
		flex: 1,
		fontFamily: fonts.body,
		fontSize: 16,
		color: colors.white,
	},
	toastButton: {
		height: 40,
		paddingHorizontal: 16,
		borderRadius: 15,
		justifyContent: "center",
		backgroundColor: colors.green,
	},
	toastButtonText: {
		fontFamily: fonts.bodyBold,
		fontSize: 16,
		color: colors.textOnGreen,
	},
});
