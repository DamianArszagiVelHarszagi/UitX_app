import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown, FadeOut, LinearTransition } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import { AvatarStack, Button } from "@/components/ui";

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

	useFocusEffect(
		useCallback(() => {
			async function load() {
				const me = await api("/me");
				const all = (await api("/friends")).filter((f) => f.requester && f.addressee);
				setRequests(all.filter((f) => f.status === "pending" && f.addressee.id === me.id).map((f) => f.requester));
				setFriends(
					all
						.filter((f) => f.status === "accepted")
						.map((f) => (f.requester.id === me.id ? f.addressee : f.requester)),
				);

				// Per vriend het eerste event waar hij naartoe gaat.
				const rows = await api("/friends/events");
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
		}, []),
	);

	async function accept(user) {
		setRequests((current) => current.filter((r) => r.id !== user.id));
		setFriends((current) => [...current, user]);
		try {
			await api(`/friends/${user.id}/accept`, { method: "POST" });
		} catch {
			setRequests((current) => [...current, user]);
			setFriends((current) => current.filter((f) => f.id !== user.id));
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

	async function remove(user) {
		setFriends((current) => current.filter((f) => f.id !== user.id));
		try {
			await api(`/friends/${user.id}`, { method: "DELETE" });
		} catch (error) {
			// 404: de vriendschap is al weg.
			if (error.status === 404) return;
			setFriends((current) => [...current, user]);
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

	// Lang drukken op een vriend om hem te verwijderen.
	function askRemove(user) {
		Alert.alert(`${user.name || "Deze vriend"} verwijderen?`, "", [
			{ text: "Annuleren", style: "cancel" },
			{ text: "Verwijderen", style: "destructive", onPress: () => remove(user) },
		]);
	}

	const query = search.trim().toLowerCase();
	const shown = friends.filter((f) => (f.name ?? "").toLowerCase().includes(query));

	return (
		<SafeAreaView style={styles.container}>
			<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
				<View style={styles.top}>
					<Pressable style={styles.round} onPress={() => router.back()}>
						<Ionicons name="chevron-back" size={24} color="#FFFFFF" />
					</Pressable>
					<Pressable style={styles.round} onPress={() => router.push("/add-friend")}>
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

				{requests.map((user, index) => (
					<Animated.View
						key={`request-${user.id}`}
						style={styles.row}
						entering={rowEntering(index)}
						exiting={rowExiting}
						layout={rowLayout}
					>
						{/* AvatarStack met 1 foto: voorletter zonder foto, geen naam eronder. */}
						<AvatarStack uris={[user.avatar_url]} names={[user.name]} size={50} />
						<View style={styles.rowText}>
							<Text style={styles.name} numberOfLines={1}>
								{user.name}
							</Text>
							<Text style={styles.sub}>Wil je vriend zijn</Text>
						</View>
						<Button label="Accepteren" onPress={() => accept(user)} />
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
							onPress={() => goingTo[user.id] && router.push({ pathname: "/detail", params: { id: goingTo[user.id].id } })}
							onLongPress={() => askRemove(user)}
						>
							<AvatarStack uris={[user.avatar_url]} names={[user.name]} size={50} />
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

				{failed && <Text style={styles.empty}>Kan je vrienden niet laden. Controleer je verbinding.</Text>}
				{loaded && !failed && friends.length === 0 && requests.length === 0 && (
					<Text style={styles.empty}>Je hebt nog geen vrienden.</Text>
				)}
				{friends.length > 0 && shown.length === 0 && <Text style={styles.empty}>Geen vrienden gevonden.</Text>}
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
		fontSize: 16,
		fontFamily: "Poppins-Regular",
		color: "#40404A",
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		paddingVertical: 10,
		paddingRight: 6,
		borderBottomWidth: 1,
		borderBottomColor: "#FFFFFF",
	},
	rowText: {
		flex: 1,
		marginLeft: 16,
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
	empty: {
		color: "#FFFFFF",
		fontSize: 16,
		fontFamily: "Poppins-Regular",
		textAlign: "center",
		marginTop: 20,
	},
});
