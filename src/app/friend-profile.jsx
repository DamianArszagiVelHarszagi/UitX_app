import { Image } from "expo-image";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import { AvatarCircle, Button, EmptyState, Heart, Tag } from "@/components/ui";
import { colors, fonts } from "@/styles/colors";

function capitalize(text) {
	return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

export default function FriendProfileScreen() {
	const { id } = useLocalSearchParams();
	const [user, setUser] = useState(null);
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
					const list = rows.filter((row) => row.event).map((row) => toEvent(row.event));
					setEvents(list.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "")));
				}
				setSaved({});
				setFailed(false);
			}
			load()
				.catch(() => setFailed(true))
				.finally(() => setLoaded(true));
		}, [id]),
	);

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
				<Pressable
					style={styles.backButton}
					hitSlop={8}
					onPress={() => router.back()}
					accessibilityRole="button"
					accessibilityLabel="Terug"
				>
					<Image source={require("@/assets/icons/back_grey.svg")} style={styles.backIcon} contentFit="contain" />
				</Pressable>

				{!loaded && <ActivityIndicator size="large" color={colors.green} />}
				{failed && <EmptyState title="Kan je vriend niet laden" text="Controleer je verbinding." />}

				{user && (
					<View style={styles.person}>
						<AvatarCircle uri={user.avatar_url} name={user.name} size={120} />
						<Text style={styles.name}>{user.name}</Text>
					</View>
				)}

				{user && events === null && (
					<EmptyState title="Nog geen vrienden" text="Je ziet iemands plannen pas als jullie vrienden zijn." />
				)}

				{user && events !== null && (
					<View style={styles.plans}>
						<Text style={styles.sectionTitle}>Gaat naar</Text>
						{events.length === 0 && (
							<EmptyState title="Nog geen plannen" text="Hier zie je de events waar je vriend naartoe gaat." />
						)}
						{events.map((event, index) => (
							<Animated.View key={event.id} entering={FadeInDown.delay(Math.min(index, 5) * 60).duration(300)}>
								<Pressable
									style={styles.plan}
									onPress={() => router.push({ pathname: "/detail", params: { id: event.id } })}
									accessibilityRole="button"
									accessibilityLabel={event.title}
								>
									<View style={styles.planTop}>
										{event.category ? <Tag label={capitalize(event.category)} /> : <View />}
										<View style={styles.heartSpace} />
									</View>
									<View>
										<Text style={styles.planTitle}>{event.title}</Text>
										<Text style={styles.planMeta}>{[event.dateText, event.city].filter(Boolean).join(", ")}</Text>
									</View>
								</Pressable>
								{/* hart buiten de kaart, anders vindt een schermlezer het niet */}
								<View style={styles.heart}>
									<Heart saved={isSaved(event)} onPress={() => toggleSave(event)} size={42} />
								</View>
							</Animated.View>
						))}
						<Button label="Vriend verwijderen" variant="secondary" onPress={askRemove} />
					</View>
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
		gap: 32,
		paddingTop: 16,
		paddingBottom: 32,
	},
	backButton: {
		width: 38,
		height: 38,
		borderRadius: 19,
		backgroundColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	backIcon: {
		width: 11,
		height: 14,
	},
	person: {
		alignItems: "center",
		gap: 16,
	},
	name: {
		color: colors.white,
		fontFamily: fonts.title,
		fontSize: 24,
		textAlign: "center",
	},
	plans: {
		gap: 32,
	},
	sectionTitle: {
		color: colors.white,
		fontFamily: fonts.title,
		fontSize: 20,
		lineHeight: 30,
	},
	plan: {
		gap: 8,
	},
	heartSpace: {
		width: 42,
		height: 42,
	},
	heart: {
		position: "absolute",
		top: 0,
		right: 0,
	},
	planTop: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
	},
	planTitle: {
		color: colors.white,
		fontFamily: fonts.title,
		fontSize: 20,
		lineHeight: 30,
	},
	planMeta: {
		color: colors.white,
		fontFamily: fonts.titleRegular,
		fontSize: 14,
	},
});
