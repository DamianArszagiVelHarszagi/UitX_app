import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { toEvent } from "@/lib/events";
import { Avatar, Button } from "@/components/ui";

export default function FriendsListScreen() {
	const [friends, setFriends] = useState([]);
	const [requests, setRequests] = useState([]);
	const [goingTo, setGoingTo] = useState({});
	const [search, setSearch] = useState("");

	useFocusEffect(
		useCallback(() => {
			async function load() {
				const me = await api("/me");
				const all = await api("/friends");
				setRequests(all.filter((f) => f.status === "pending" && f.addressee.id === me.id).map((f) => f.requester));
				setFriends(
					all
						.filter((f) => f.status === "accepted")
						.map((f) => (f.requester.id === me.id ? f.addressee : f.requester)),
				);

				const rows = await api("/friends/events");
				const plans = {};
				for (const row of rows) plans[row.user.id] = toEvent(row.event).title;
				setGoingTo(plans);
			}
			load();
		}, []),
	);

	async function accept(user) {
		await api(`/friends/${user.id}/accept`, { method: "POST" });
		setRequests(requests.filter((r) => r.id !== user.id));
		setFriends([...friends, user]);
	}

	// Lang drukken op een vriend om hem te verwijderen.
	async function remove(user) {
		await api(`/friends/${user.id}`, { method: "DELETE" });
		setFriends(friends.filter((f) => f.id !== user.id));
	}

	const shown = friends.filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));

	return (
		<SafeAreaView style={styles.container}>
			<ScrollView>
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
				/>
			</View>

			<View style={{ height: 40 }} />
				{requests.map((user) => (
					<View key={user.id} style={styles.row}>
						<Avatar uri={user.avatar_url} size={50} />
						<View style={styles.rowText}>
							<Text style={styles.name}>{user.name}</Text>
							<Text style={styles.sub}>Wil je vriend zijn</Text>
						</View>
						<Button label="Accepteren" onPress={() => accept(user)} />
					</View>
				))}
				{shown.map((user) => (
					<Pressable key={user.id} style={styles.row} onLongPress={() => Alert.alert(`${user.name} verwijderen?`, "", [{ text: "Annuleren" }, { text: "Verwijderen", style: "destructive", onPress: () => remove(user) }])}>
						<Avatar uri={user.avatar_url} size={50} />
						<View style={styles.rowText}>
							<Text style={styles.name}>{user.name}</Text>
							<Text style={styles.sub}>
								{goingTo[user.id] ? `Gaat naar ${goingTo[user.id]}` : "Nog geen plannen"}
							</Text>
						</View>
						<Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
					</Pressable>
				))}
				{shown.length === 0 && requests.length === 0 && <Text style={styles.empty}>Geen vrienden gevonden.</Text>}
			</ScrollView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		paddingHorizontal: 16,
	},
	top: {
		flexDirection: "row",
		justifyContent: "space-between",
		marginTop: 16,
		paddingHorizontal: 4,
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
		height: 42,
		marginTop: 20,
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
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		paddingVertical: 10,
		borderBottomWidth: 1,
		borderBottomColor: "#FFFFFF",
	},
	rowText: {
		flex: 1,
		marginLeft: 12,
	},
	name: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 20,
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
