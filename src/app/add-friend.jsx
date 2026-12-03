import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { AvatarStack, Button } from "@/components/ui";

export default function AddFriendScreen() {
	const [search, setSearch] = useState("");
	const [users, setUsers] = useState([]);
	// Per gebruiker: "friend", "sent" (jij vroeg) of "incoming" (hij vroeg).
	const [relation, setRelation] = useState({});
	const [loaded, setLoaded] = useState(false);
	const [failed, setFailed] = useState(false);

	useFocusEffect(
		useCallback(() => {
			async function load() {
				const me = await api("/me");
				const all = await api("/friends");
				const result = {};
				for (const f of all) {
					if (!f.requester || !f.addressee) continue;
					const iAsked = f.requester.id === me.id;
					const other = iAsked ? f.addressee : f.requester;
					if (f.status === "accepted") result[other.id] = "friend";
					else result[other.id] = iAsked ? "sent" : "incoming";
				}
				setRelation(result);
			}
			load().catch(() => {});
		}, []),
	);

	// Zoeken 300 ms na de laatste letter. Een ouder antwoord overschrijft geen nieuwer.
	useEffect(() => {
		let ignore = false;
		const timer = setTimeout(() => {
			api(`/users?search=${encodeURIComponent(search.trim())}`)
				.then((result) => {
					if (ignore) return;
					setUsers(result?.data ?? []);
					setFailed(false);
				})
				.catch(() => {
					if (!ignore) setFailed(true);
				})
				.finally(() => {
					if (!ignore) setLoaded(true);
				});
		}, 300);
		return () => {
			ignore = true;
			clearTimeout(timer);
		};
	}, [search]);

	async function add(user) {
		setRelation((current) => ({ ...current, [user.id]: "sent" }));
		try {
			await api(`/friends/${user.id}`, { method: "POST" });
		} catch (error) {
			// 409: er is al een aanvraag of vriendschap.
			if (error.status === 409) return;
			setRelation((current) => ({ ...current, [user.id]: undefined }));
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

	async function accept(user) {
		setRelation((current) => ({ ...current, [user.id]: "friend" }));
		try {
			await api(`/friends/${user.id}/accept`, { method: "POST" });
		} catch {
			setRelation((current) => ({ ...current, [user.id]: "incoming" }));
			Alert.alert("Dat lukte niet", "Probeer het later opnieuw.");
		}
	}

	return (
		<SafeAreaView style={styles.container}>
			<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
				<View style={styles.top}>
					<Pressable style={styles.round} onPress={() => router.back()}>
						<Ionicons name="chevron-back" size={24} color="#FFFFFF" />
					</Pressable>
				</View>
				<View style={styles.search}>
					<Ionicons name="search" size={18} color="#1EFF00" />
					<TextInput
						style={styles.searchInput}
						placeholder="Zoek mensen"
						placeholderTextColor="#8E8E93"
						value={search}
						onChangeText={setSearch}
						autoCapitalize="none"
						autoCorrect={false}
					/>
				</View>

				<View style={{ height: 68 }} />

				{users.map((user, index) => {
					const status = relation[user.id];
					return (
						<Animated.View
							key={user.id}
							style={styles.row}
							entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(250)}
						>
							<AvatarStack uris={[user.avatar_url]} names={[user.name]} size={50} />
							<Text style={styles.name} numberOfLines={1}>
								{user.name}
							</Text>
							{/* Nieuwe key bij elke status: de knop komt zacht opnieuw binnen. */}
							<Animated.View key={status ?? "none"} entering={FadeIn.duration(200)}>
								{status === "friend" && <Button label="Vriend" variant="secondary" />}
								{status === "sent" && <Button label="Verstuurd" variant="secondary" />}
								{status === "incoming" && <Button label="Accepteren" onPress={() => accept(user)} />}
								{!status && <Button label="Toevoegen" onPress={() => add(user)} />}
							</Animated.View>
						</Animated.View>
					);
				})}

				{failed && <Text style={styles.empty}>Geen verbinding. Probeer het later opnieuw.</Text>}
				{loaded && !failed && users.length === 0 && <Text style={styles.empty}>Niemand gevonden.</Text>}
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
		borderBottomWidth: 1,
		borderBottomColor: "#FFFFFF",
	},
	name: {
		flex: 1,
		marginLeft: 16,
		marginRight: 8,
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 18,
	},
	empty: {
		color: "#FFFFFF",
		fontSize: 16,
		fontFamily: "Poppins-Regular",
		textAlign: "center",
		marginTop: 20,
	},
});
