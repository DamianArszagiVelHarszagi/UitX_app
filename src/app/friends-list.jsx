import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown, FadeOut, LinearTransition } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import { AvatarCircle, Button, EmptyState } from "@/components/ui";

// Rijen komen zacht binnen en schuiven zacht weg.
function rowEntering(index) {
	return FadeInDown.delay(Math.min(index, 8) * 40).duration(250);
}
const rowExiting = FadeOut.duration(200);
const rowLayout = LinearTransition.duration(250);

export default function FriendsListScreen() {
	const [friends, setFriends] = useState([]);
	const [requests, setRequests] = useState([]);
	const [goingTo, setGoingTo] = useState({});
	const [search, setSearch] = useState("");
	const [loaded, setLoaded] = useState(false);
	const [failed, setFailed] = useState(false);
	// Telt op na aanvaarden, dan laadt alles opnieuw.
	const [reload, setReload] = useState(0);

	useFocusEffect(
		useCallback(() => {
			async function load() {
				const [me, friendships, rows] = await Promise.all([api("/me"), api("/friends"), api("/friends/events")]);
				const links = friendships.filter((link) => link.requester && link.addressee);
				const incoming = links.filter((link) => link.status === "pending" && link.addressee.id === me.id);
				const accepted = links.filter((link) => link.status === "accepted");
				setRequests(incoming.map((link) => link.requester));
				setFriends(accepted.map((link) => (link.requester.id === me.id ? link.addressee : link.requester)));

				// Per vriend het eerste event waar hij naartoe gaat.
				const plans = {};
				for (const row of rows) {
					if (!row.event || !row.user) continue;
					const event = toEvent(row.event);
					const current = plans[row.user.id];
					if (!current || (event.date ?? "") < (current.date ?? "")) plans[row.user.id] = event;
				}
				setGoingTo(plans);
				setFailed(false);
			}
			load()
				.catch(() => setFailed(true))
				.finally(() => setLoaded(true));
			// reload staat er bewust in: nieuwe waarde = opnieuw laden
			// eslint-disable-next-line react-hooks/exhaustive-deps
		}, [reload]),
	);

	async function accept(user) {
		setRequests((current) => current.filter((r) => r.id !== user.id));
		setFriends((current) => [...current, user]);
		try {
			await api(`/friends/${user.id}/accept`, { method: "POST" });
			setReload((count) => count + 1);
		} catch (error) {
			setFriends((current) => current.filter((f) => f.id !== user.id));
			// bij 404 is het verzoek ingetrokken, dus gwn uit de lijst laten
			if (error.status === 404) return;
			setRequests((current) => [...current, user]);
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

	async function decline(user) {
		setRequests((current) => current.filter((r) => r.id !== user.id));
		try {
			await api(`/friends/${user.id}`, { method: "DELETE" });
		} catch (error) {
			// 404: het verzoek is al weg.
			if (error.status === 404) return;
			setRequests((current) => [...current, user]);
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

	const query = search.trim().toLowerCase();
	const shown = friends.filter((f) => (f.name ?? "").toLowerCase().includes(query));

	return (
		<SafeAreaView style={styles.container}>
			<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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
					<Pressable
						style={styles.round}
						hitSlop={4}
						onPress={() => router.push("/add-friend")}
						accessibilityRole="button"
						accessibilityLabel="Vriend toevoegen"
					>
						<Ionicons name="person-add" size={20} color="#FFFFFF" />
					</Pressable>
				</View>
				<View style={styles.search}>
					<Ionicons name="search" size={18} color="#1EFF00" />
					<TextInput
						style={styles.searchInput}
						placeholder="Zoek vrienden"
						placeholderTextColor="#8E8E93"
						value={search}
						onChangeText={setSearch}
						autoCorrect={false}
					/>
				</View>

				<View style={{ height: 68 }} />

				{requests.length > 0 && <Text style={styles.sectionTitle}>Vriendschapsverzoeken</Text>}
				{requests.map((user, index) => (
					<Animated.View
						key={`request-${user.id}`}
						style={styles.request}
						entering={rowEntering(index)}
						exiting={rowExiting}
						layout={rowLayout}
					>
						<View style={styles.requestTop}>
							<AvatarCircle uri={user.avatar_url} name={user.name} size={50} />
							<View style={styles.rowText}>
								<Text style={styles.name} numberOfLines={1}>
									{user.name}
								</Text>
								<Text style={styles.sub}>Wil je vriend zijn</Text>
							</View>
						</View>
						<View style={styles.requestButtons}>
							<Button label="Accepteren" onPress={() => accept(user)} style={styles.flex} />
							<Button label="Weigeren" variant="secondary" onPress={() => decline(user)} style={styles.flex} />
						</View>
					</Animated.View>
				))}

				{shown.map((user, index) => (
					<Animated.View
						key={`friend-${user.id}`}
						entering={rowEntering(index)}
						exiting={rowExiting}
						layout={rowLayout}
					>
						<Pressable
							style={styles.row}
							onPress={() => router.push({ pathname: "/friend-profile", params: { id: user.id } })}
							accessibilityRole="button"
							accessibilityLabel={user.name}
						>
							<AvatarCircle uri={user.avatar_url} name={user.name} size={50} />
							<View style={styles.rowText}>
								<Text style={styles.name} numberOfLines={1}>
									{user.name}
								</Text>
								<Text style={styles.sub} numberOfLines={1}>
									{goingTo[user.id] ? `Gaat naar ${goingTo[user.id].title}` : "Nog geen plannen"}
								</Text>
							</View>
							<Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
						</Pressable>
					</Animated.View>
				))}

				{!loaded && <ActivityIndicator size="large" color="#1EFF00" style={styles.loading} />}
				{failed && <EmptyState title="Kan je vrienden niet laden" text="Controleer je verbinding." />}
				{loaded && !failed && friends.length === 0 && requests.length === 0 && (
					<EmptyState title="Je hebt nog geen vrienden" text="Voeg vrienden toe met de knop rechtsboven." />
				)}
				{friends.length > 0 && shown.length === 0 && (
					<EmptyState title="Geen vrienden gevonden" text="Probeer een andere naam." />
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
		justifyContent: "space-between",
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
	search: {
		flexDirection: "row",
		alignItems: "center",
		height: 40,
		marginTop: 36,
		marginHorizontal: 7,
		paddingHorizontal: 14,
		borderRadius: 30,
		borderWidth: 1,
		borderColor: "#1EFF00",
		backgroundColor: "#FFFFFF",
	},
	searchInput: {
		flex: 1,
		marginLeft: 8,
		paddingVertical: 0,
		fontSize: 16,
		fontFamily: "Poppins-Regular",
		color: "#000000",
	},
	sectionTitle: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		paddingVertical: 10,
		paddingRight: 6,
	},
	request: {
		paddingVertical: 12,
	},
	requestTop: {
		flexDirection: "row",
		alignItems: "center",
	},
	requestButtons: {
		flexDirection: "row",
		gap: 8,
		marginTop: 12,
	},
	flex: {
		flex: 1,
	},
	loading: {
		marginTop: 20,
	},
	rowText: {
		flex: 1,
		marginLeft: 19,
		marginRight: 8,
	},
	name: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
	},
	sub: {
		color: "#FFFFFF",
		fontFamily: "Poppins-Regular",
		fontSize: 14,
	},
});
