import { useCallback, useState } from "react";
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

export default function HomeScreen() {
	const router = useRouter();
	const [events, setEvents] = useState(null);
	const [failed, setFailed] = useState(false);
	// Een nieuwe key bij het verlaten van Home: terug op Home begint de feed weer bovenaan.
	const [feedKey, setFeedKey] = useState(0);

	const loadEvents = useCallback(() => {
		setFailed(false);
		api("/events")
			.then((json) => {
				// Geen foto: niet tonen (publiq). Al geswipet (going of save): niet opnieuw tonen.
				const list = (json?.data ?? []).map(toEvent).filter((event) => event.photo && !event.myStatus);
				setEvents(list);
			})
			.catch(() => setFailed(true));
	}, []);

	useFocusEffect(
		useCallback(() => {
			loadEvents();
			return () => setFeedKey((key) => key + 1);
		}, [loadEvents]),
	);

	function handleSwipe(event, answer) {
		setEvents((list) => list.filter((item) => item.id !== event.id));
		api(`/events/${event.id}/${answer}`, { method: "POST" }).catch(() => {});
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
						<EventFeed key={feedKey} events={events} onSwipe={handleSwipe} />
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
