import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import { AvatarCircle, Button, EmptyState, Heart, Tag } from "@/components/ui";

// "concert" -> "Concert"
function capitalize(text) {
	return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

export default function FriendProfileScreen() {
	const { id } = useLocalSearchParams();
	const [user, setUser] = useState(null);
	// null: geen vriend (403), dan zie je zijn plannen niet.
	const [events, setEvents] = useState([]);
	const [saved, setSaved] = useState({});
	const [loaded, setLoaded] = useState(false);
	const [failed, setFailed] = useState(false);

	useFocusEffect(
		useCallback(() => {
			async function load() {
				const [person, rows] = await Promise.all([
					api(`/users/${id}`),
					api(`/friends/${id}/events`).catch((error) => {
						if (error.status === 403) return null;
						throw error;
					}),
				]);
				setUser(person);
				if (rows === null) {
					setEvents(null);
				} else {
					// is_saved apart en nie myStatus: bewaard EN going geeft myStatus "going" en dan stond het hartje leeg
					const list = rows.filter((row) => row.event).map((row) => ({ ...toEvent(row.event), isSaved: row.event.is_saved }));
					setEvents(list.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "")));
				}
				// Verse data van de backend: de hartjes van vorige keer vergeten.
				setSaved({});
				setFailed(false);
			}
			load()
				.catch(() => setFailed(true))
				.finally(() => setLoaded(true));
		}, [id]),
	);

	// Een hartje dat je hier aantikte wint van wat de backend zei.
	function isSaved(event) {
		return saved[event.id] ?? event.isSaved;
	}

	async function toggleSave(event) {
		const wasSaved = isSaved(event);
		setSaved((current) => ({ ...current, [event.id]: !wasSaved }));
		try {
			await api(`/events/${event.id}/save`, { method: wasSaved ? "DELETE" : "POST" });
		} catch {
			setSaved((current) => ({ ...current, [event.id]: wasSaved }));
		}
	}

	async function remove() {
		try {
			await api(`/friends/${id}`, { method: "DELETE" });
		} catch (error) {
			// 404: de vriendschap is al weg.
			if (error.status !== 404) {
				Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
				return;
			}
		}
		router.back();
	}

	function askRemove() {
		Alert.alert(`${user?.name || "Deze vriend"} verwijderen?`, "Jullie zijn dan geen vrienden meer.", [
			{ text: "Annuleren", style: "cancel" },
			{ text: "Verwijderen", style: "destructive", onPress: remove },
		]);
	}

	return (
		<SafeAreaView style={styles.container}>
			<ScrollView contentContainerStyle={styles.content}>
				<View style={styles.top}>
					<Pressable
						style={styles.round}
						hitSlop={4}
						onPress={() => router.back()}
						accessibilityRole="button"
						accessibilityLabel="Terug"
					>
						<Ionicons name="chevron-back" size={24} color="#FFFFFF" />
					</Pressable>
				</View>

				{!loaded && <ActivityIndicator size="large" color="#1EFF00" style={styles.loading} />}
				{failed && <EmptyState title="Kan je vriend niet laden" text="Controleer je verbinding." />}

				{user && (
					<View style={styles.person}>
						<AvatarCircle uri={user.avatar_url} name={user.name} size={120} />
						<Text style={styles.name}>{user.name}</Text>
					</View>
				)}

				{user && events === null && (
					<EmptyState
						title="Nog geen vrienden"
						text="Je ziet iemands plannen pas als jullie vrienden zijn."
					/>
				)}

				{user && events !== null && (
					<>
						<Text style={styles.sectionTitle}>Gaat naar</Text>
						{events.length === 0 && (
							<EmptyState title="Nog geen plannen" text="Hier zie je de events waar je vriend naartoe gaat." />
						)}
						{events.map((event, index) => (
							<Animated.View key={event.id} entering={FadeInDown.delay(Math.min(index, 5) * 60).duration(300)}>
								{index > 0 && <View style={styles.line} />}
								<View style={styles.plan}>
									{/* De hartknop staat naast de rij, niet erin: een knop in een knop werkt slecht met een schermlezer. */}
									<Pressable
										onPress={() => router.push({ pathname: "/detail", params: { id: event.id } })}
										accessibilityRole="button"
										accessibilityLabel={event.title}
									>
										<View style={styles.planTop}>{event.category ? <Tag label={capitalize(event.category)} /> : <View />}</View>
										<Text style={styles.planTitle}>{event.title}</Text>
										<Text style={styles.sub}>{[event.city, event.dateText].filter(Boolean).join(", ")}</Text>
									</Pressable>
									{/* Heart popt zelf al als het aan gaat. */}
									<View style={styles.heart}>
										<Heart saved={isSaved(event)} onPress={() => toggleSave(event)} size={42} />
									</View>
								</View>
							</Animated.View>
						))}
						<Button label="Vriend verwijderen" variant="secondary" onPress={askRemove} style={styles.removeButton} />
					</>
				)}
			</ScrollView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		paddingHorizontal: 16,
	},
	content: {
		paddingBottom: 40,
	},
	top: {
		flexDirection: "row",
		marginTop: 16,
		paddingLeft: 10,
	},
	round: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	loading: {
		marginTop: 40,
	},
	person: {
		alignItems: "center",
		marginTop: 24,
	},
	name: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 28,
		textAlign: "center",
		marginTop: 16,
	},
	sectionTitle: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
		marginTop: 36,
		marginBottom: 8,
	},
	plan: {
		paddingVertical: 24,
	},
	planTop: {
		minHeight: 42,
		alignItems: "flex-start",
	},
	heart: {
		position: "absolute",
		top: 24,
		right: 0,
	},
	planTitle: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
		marginTop: 6,
		marginRight: 50,
		marginBottom: 10,
	},
	sub: {
		color: "#FFFFFF",
		fontFamily: "Poppins-Regular",
		fontSize: 14,
	},
	line: {
		height: 1,
		backgroundColor: "#FFFFFF",
		marginHorizontal: 32,
	},
	removeButton: {
		marginTop: 40,
	},
});
